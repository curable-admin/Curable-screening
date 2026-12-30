CREATE DEFINER=`annadurai`@`%` PROCEDURE `sp_generate_dynamic_screening_report`(
    IN p_config_version_id BIGINT,
    IN p_camp_ids JSON,
    IN p_start_date DATE,
    IN p_end_date DATE,
    IN p_disease_master_ids JSON
)
BEGIN
    DECLARE v_dynamic_columns LONGTEXT DEFAULT NULL;
    DECLARE v_sql LONGTEXT;
    DECLARE v_version_status VARCHAR(20);
    DECLARE v_prepared BOOLEAN DEFAULT FALSE;
    DECLARE v_has_specialty_filter BOOLEAN DEFAULT FALSE;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        IF v_prepared THEN
            DEALLOCATE PREPARE dynamic_screening_stmt;
        END IF;
        DROP TEMPORARY TABLE IF EXISTS tmp_dynamic_report_base;
        DROP TEMPORARY TABLE IF EXISTS tmp_dynamic_latest_test;
        DROP TEMPORARY TABLE IF EXISTS tmp_dynamic_json_values;
        DROP TEMPORARY TABLE IF EXISTS tmp_dynamic_report_values;
        RESIGNAL;
    END;

    IF p_config_version_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Configuration version is required';
    END IF;

    IF p_camp_ids IS NULL OR JSON_TYPE(p_camp_ids) <> 'ARRAY' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Camp IDs must be supplied as a JSON array';
    END IF;

    IF p_start_date IS NULL OR p_end_date IS NULL OR p_start_date > p_end_date THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid report date range';
    END IF;

    IF p_disease_master_ids IS NOT NULL THEN
        IF JSON_TYPE(p_disease_master_ids) <> 'ARRAY' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Specialties must be supplied as a JSON array';
        END IF;

        IF JSON_LENGTH(p_disease_master_ids) > 0 THEN
            IF EXISTS (
                SELECT 1
                FROM JSON_TABLE(
                    p_disease_master_ids,
                    '$[*]' COLUMNS (
                        diseaseMasterId BIGINT PATH '$' NULL ON EMPTY NULL ON ERROR
                    )
                ) ids
                WHERE ids.diseaseMasterId IS NULL
                   OR ids.diseaseMasterId <= 0
            ) THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Invalid specialty ID in input';
            END IF;

            SET v_has_specialty_filter = TRUE;
        END IF;
    END IF;

    SELECT status
      INTO v_version_status
      FROM report_config_version
     WHERE id = p_config_version_id
     LIMIT 1;

    IF v_version_status IS NULL OR v_version_status <> 'PUBLISHED' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Only a published report configuration can be executed';
    END IF;

    IF EXISTS (
        SELECT 1
          FROM report_field_config
         WHERE configVersionId = p_config_version_id
           AND isActive = 1
           AND isVisible = 1
           AND fieldKey NOT REGEXP '^[a-z][a-z0-9_]{0,99}$'
    ) OR EXISTS (
        SELECT 1
          FROM report_field_option_config o
          JOIN report_field_config f ON f.id = o.reportFieldConfigId
         WHERE f.configVersionId = p_config_version_id
           AND f.isActive = 1
           AND o.isActive = 1
           AND o.outputFieldKey NOT REGEXP '^[a-z][a-z0-9_]{0,99}$'
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid dynamic report field key';
    END IF;

    SET SESSION group_concat_max_len = 4194304;

    DROP TEMPORARY TABLE IF EXISTS tmp_dynamic_report_base;
    DROP TEMPORARY TABLE IF EXISTS tmp_dynamic_latest_test;
    DROP TEMPORARY TABLE IF EXISTS tmp_dynamic_json_values;
    DROP TEMPORARY TABLE IF EXISTS tmp_dynamic_report_values;

    /*
      Select the latest candidateTest record for each candidate + revisit +
      diseaseTestMasterId. If multiple disease IDs map to the same report
      field key, the final value-ranking step selects the latest value.
    */
    CREATE TEMPORARY TABLE tmp_dynamic_latest_test
    ENGINE=InnoDB
    AS
    SELECT
        ranked.candidateTestId,
        ranked.candidateId,
        ranked.campId,
        ranked.diseaseTestMasterId,
        ranked.sectionName,
        ranked.revisitId,
        ranked.testResult,
        ranked.createdDate,
        ranked.createdBy,
        ranked.lastModifiedDate,
        ranked.lastModifiedBy,
        ranked.completed
    FROM (
        SELECT
            ct.id AS candidateTestId,
            ct.candidateId,
            ca.campId,
            ct.diseaseTestMasterId,
            sectionMap.sectionName,
            ct.revisitId,
            ct.testResult,
            ct.createdDate,
            ct.createdBy,
            ct.lastModifiedDate,
            ct.lastModifiedBy,
            ct.completed,
            ROW_NUMBER() OVER (
                PARTITION BY ct.candidateId, ct.revisitId, ct.diseaseTestMasterId
                ORDER BY ct.lastModifiedDate DESC, ct.id DESC
            ) AS rowNum
        FROM candidatetest ct
        JOIN candidate ca ON ca.id = ct.candidateId
        JOIN diseasetestmaster dtm ON dtm.id = ct.diseaseTestMasterId
        JOIN (
            SELECT DISTINCT diseaseTestMasterId, sectionName
            FROM report_field_config
            WHERE configVersionId = p_config_version_id
              AND isActive = 1
        ) sectionMap ON sectionMap.diseaseTestMasterId = ct.diseaseTestMasterId
        WHERE  ct.lastModifiedDate >= p_start_date
          AND ct.lastModifiedDate < DATE_ADD(p_end_date, INTERVAL 1 DAY)
          AND (
              NOT v_has_specialty_filter
              OR EXISTS (
                  SELECT 1
                  FROM JSON_TABLE(
                      p_disease_master_ids,
                      '$[*]' COLUMNS (diseaseMasterId BIGINT PATH '$')
                  ) sp_filter
                  WHERE sp_filter.diseaseMasterId = dtm.diseaseMasterId
              )
          )
          AND EXISTS (
              SELECT 1
              FROM report_field_config cfg
              WHERE cfg.configVersionId = p_config_version_id
                AND cfg.diseaseTestMasterId = ct.diseaseTestMasterId
                AND cfg.isActive = 1
                AND (
                    cfg.isVisible = 1
                    OR EXISTS (
                        SELECT 1
                        FROM report_field_option_config optionCfg
                        WHERE optionCfg.reportFieldConfigId = cfg.id
                          AND optionCfg.isActive = 1
                    )
                )
          )
          AND EXISTS (
              SELECT 1
              FROM JSON_TABLE(
                  p_camp_ids,
                  '$[*]' COLUMNS (campId BIGINT PATH '$')
              ) camp_filter
              WHERE camp_filter.campId = ca.campId
          )
    ) ranked
    WHERE ranked.rowNum = 1;
    CREATE TEMPORARY TABLE tmp_dynamic_report_base
    ENGINE=InnoDB
    AS
    SELECT DISTINCT
        ca.id AS candidateId,
        ca.campId,
        cm.campIdPrefix,
        cm.name AS campName,
        ca.registraionId,
        ca.name AS candidateName,
        CAST(ca.gender AS CHAR(50)) AS gender,
        CASE
            WHEN ca.dob IS NULL THEN NULL
            ELSE YEAR(CURDATE()) - YEAR(ca.dob)
        END AS age,
        lt.revisitId
    FROM tmp_dynamic_latest_test lt
    JOIN candidate ca ON ca.id = lt.candidateId
    LEFT JOIN camp cm ON cm.id = ca.campId;

    /*
      Expand the JSON params array once. Both normal fields and option columns
      reuse this extracted table.
    */
    CREATE TEMPORARY TABLE tmp_dynamic_json_values
    ENGINE=InnoDB
    AS
    SELECT
        lt.candidateTestId,
        lt.candidateId,
        lt.revisitId,
        lt.diseaseTestMasterId,
        lt.lastModifiedDate,
        jt.testName,
        jt.singleVal,
        jt.multiVal
    FROM tmp_dynamic_latest_test lt
    JOIN JSON_TABLE(
        lt.testResult,
        '$.params[*]'
        COLUMNS (
            testName VARCHAR(255) PATH '$.testName',
            singleVal VARCHAR(1000) PATH '$.selectedValue[0]' NULL ON EMPTY,
            NESTED PATH '$.selectedValues[*]'
            COLUMNS (
                multiVal VARCHAR(1000) PATH '$'
            )
        )
    ) jt ON TRUE;

    CREATE TEMPORARY TABLE tmp_dynamic_report_values (
        candidateTestId BIGINT NOT NULL,
        candidateId BIGINT NOT NULL,
        revisitId BIGINT NULL,
        diseaseTestMasterId BIGINT NOT NULL,
        fieldKey VARCHAR(100) NOT NULL,
        fieldValue LONGTEXT NULL,
        lastModifiedDate DATETIME NULL,
        KEY idx_tmp_dynamic_values (candidateId, revisitId, fieldKey)
    ) ENGINE=InnoDB;

    /* JSON-backed fields */
    INSERT INTO tmp_dynamic_report_values
        (candidateTestId, candidateId, revisitId, diseaseTestMasterId, fieldKey, fieldValue, lastModifiedDate)
    SELECT
        j.candidateTestId,
        j.candidateId,
        j.revisitId,
        j.diseaseTestMasterId,
        cfg.fieldKey,
        CASE
            WHEN LOWER(REPLACE(COALESCE(cfg.valueType, ''), ' ', '')) = 'multiselect'
            THEN GROUP_CONCAT(
                DISTINCT j.multiVal ORDER BY j.multiVal SEPARATOR ', '
            )
            ELSE COALESCE(
                MAX(j.singleVal),
                GROUP_CONCAT(DISTINCT j.multiVal ORDER BY j.multiVal SEPARATOR ', ')
            )
        END AS fieldValue,
        MAX(j.lastModifiedDate) AS lastModifiedDate
    FROM tmp_dynamic_json_values j
    JOIN report_field_config cfg
      ON cfg.configVersionId = p_config_version_id
     AND cfg.diseaseTestMasterId = j.diseaseTestMasterId
     AND cfg.testName = j.testName
     AND cfg.sourceType = 'JSON'
     AND cfg.isActive = 1
     AND cfg.isVisible = 1
    GROUP BY
        j.candidateTestId,
        j.candidateId,
        j.revisitId,
        j.diseaseTestMasterId,
        cfg.fieldKey,
        cfg.valueType;

    /* System fields: created/modified dates, users and completion status */
    INSERT INTO tmp_dynamic_report_values
        (candidateTestId, candidateId, revisitId, diseaseTestMasterId, fieldKey, fieldValue, lastModifiedDate)
    SELECT
        lt.candidateTestId,
        lt.candidateId,
        lt.revisitId,
        lt.diseaseTestMasterId,
        cfg.fieldKey,
        CASE cfg.sourceKey
            WHEN 'createdDate' THEN DATE_FORMAT(
                CONVERT_TZ(lt.createdDate, '+00:00', '+05:30'),
                '%d-%m-%Y %H:%i:%s'
            )
            WHEN 'createdBy' THEN CAST(lt.createdBy AS CHAR)
            WHEN 'lastModifiedDate' THEN DATE_FORMAT(
                CONVERT_TZ(lt.lastModifiedDate, '+00:00', '+05:30'),
                '%d-%m-%Y %H:%i:%s'
            )
            WHEN 'lastModifiedBy' THEN CAST(lt.lastModifiedBy AS CHAR)
           WHEN 'completed' THEN
    CASE
        WHEN lt.completed = 1 THEN 'COMPLETED'
        ELSE 'PENDING'
    END
ELSE NULL
        END,
        lt.lastModifiedDate
    FROM tmp_dynamic_latest_test lt
    JOIN report_field_config cfg
      ON cfg.configVersionId = p_config_version_id
     AND cfg.diseaseTestMasterId = lt.diseaseTestMasterId
     AND cfg.sourceType = 'SYSTEM'
     AND cfg.isActive = 1
     AND cfg.isVisible = 1;

    /*
      Multi-select option columns. A selected option becomes YES.
      If the configured negative answer (e.g. Referral = No) is present,
      the option column becomes NO. Otherwise it remains NULL.
    */
    INSERT INTO tmp_dynamic_report_values
        (candidateTestId, candidateId, revisitId, diseaseTestMasterId, fieldKey, fieldValue, lastModifiedDate)
    SELECT
        lt.candidateTestId,
        lt.candidateId,
        lt.revisitId,
        lt.diseaseTestMasterId,
        opt.outputFieldKey,
        CASE
            WHEN MAX(
                CASE
                    WHEN selected.testName = parentCfg.testName
                     AND selected.multiVal = opt.optionValue
                    THEN 1 ELSE 0
                END
            ) = 1 THEN 'YES'
            WHEN opt.negativeWhenTestName IS NOT NULL
             AND MAX(
                CASE
                    WHEN selected.testName = opt.negativeWhenTestName
                     AND COALESCE(selected.singleVal, selected.multiVal) = opt.negativeWhenValue
                    THEN 1 ELSE 0
                END
             ) = 1 THEN 'NO'
            ELSE NULL
        END AS optionValue,
        lt.lastModifiedDate
    FROM tmp_dynamic_latest_test lt
    JOIN report_field_config parentCfg
      ON parentCfg.configVersionId = p_config_version_id
     AND parentCfg.diseaseTestMasterId = lt.diseaseTestMasterId
     AND parentCfg.sourceType = 'JSON'
     AND parentCfg.isActive = 1
    JOIN report_field_option_config opt
      ON opt.reportFieldConfigId = parentCfg.id
     AND opt.isActive = 1
    LEFT JOIN tmp_dynamic_json_values selected
      ON selected.candidateId = lt.candidateId
     AND selected.revisitId <=> lt.revisitId
     AND selected.diseaseTestMasterId = lt.diseaseTestMasterId
     AND (
          selected.testName = parentCfg.testName
          OR selected.testName = opt.negativeWhenTestName
     )
    GROUP BY
        lt.candidateTestId,
        lt.candidateId,
        lt.revisitId,
        lt.diseaseTestMasterId,
        opt.outputFieldKey,
        opt.optionValue,
        parentCfg.testName,
        opt.negativeWhenTestName,
        opt.negativeWhenValue,
        lt.lastModifiedDate
    HAVING optionValue IS NOT NULL;

    /*
      Build the dynamic select list from JSON, SYSTEM and OPTION fields.
      The field keys are validated above before being interpolated as aliases.
    */
    SELECT GROUP_CONCAT(
        CONCAT(
            'MAX(CASE WHEN v.fieldKey = ',
            QUOTE(columnsToBuild.fieldKey),
            ' THEN UPPER(v.fieldValue) END) AS `',
            columnsToBuild.fieldKey,
            '`'
        )
        ORDER BY columnsToBuild.displayOrder, columnsToBuild.fieldKey
        SEPARATOR ', '
    )
    INTO v_dynamic_columns
    FROM (
        SELECT fieldKey, MIN(displayOrder) AS displayOrder
        FROM (
            SELECT
                cfg.fieldKey,
                cfg.displayOrder
            FROM report_field_config cfg
            LEFT JOIN diseasetestmaster dtm
              ON dtm.id = cfg.diseaseTestMasterId
            WHERE cfg.configVersionId = p_config_version_id
              AND cfg.isActive = 1
              AND cfg.isVisible = 1
              AND (
                  NOT v_has_specialty_filter
                  OR EXISTS (
                      SELECT 1
                      FROM JSON_TABLE(
                          p_disease_master_ids,
                          '$[*]' COLUMNS (diseaseMasterId BIGINT PATH '$')
                      ) sp_filter
                      WHERE sp_filter.diseaseMasterId = dtm.diseaseMasterId
                  )
              )

            UNION ALL

            SELECT
                opt.outputFieldKey AS fieldKey,
                opt.displayOrder
            FROM report_field_option_config opt
            JOIN report_field_config cfg
              ON cfg.id = opt.reportFieldConfigId
            LEFT JOIN diseasetestmaster dtm
              ON dtm.id = cfg.diseaseTestMasterId
            WHERE cfg.configVersionId = p_config_version_id
              AND cfg.isActive = 1
              AND opt.isActive = 1
              AND (
                  NOT v_has_specialty_filter
                  OR EXISTS (
                      SELECT 1
                      FROM JSON_TABLE(
                          p_disease_master_ids,
                          '$[*]' COLUMNS (diseaseMasterId BIGINT PATH '$')
                      ) sp_filter
                      WHERE sp_filter.diseaseMasterId = dtm.diseaseMasterId
                  )
              )
        ) allColumns
        GROUP BY fieldKey
    ) columnsToBuild;

    SET v_sql = CONCAT(
        'SELECT ',
        'UPPER(b.campIdPrefix) AS OUTREACHCLINICID, ',
        'UPPER(b.campName) AS OUTREACHCLINICNAME, ',
        'UPPER(b.registraionId) AS REGISTRATIONID, ',
        'UPPER(b.candidateName) AS CANDIDATENAME, ',
        'UPPER(b.gender) AS GENDER, ',
        'b.age AS AGE',
        IF(v_dynamic_columns IS NULL OR v_dynamic_columns = '',
           '',
           CONCAT(', ', v_dynamic_columns)),
        ' FROM tmp_dynamic_report_base b ',
        ' LEFT JOIN (',
        '   SELECT candidateId, revisitId, fieldKey, fieldValue ',
        '   FROM (',
        '     SELECT rv.candidateId, rv.revisitId, rv.fieldKey, rv.fieldValue, ',
        '       ROW_NUMBER() OVER (PARTITION BY rv.candidateId, rv.revisitId, rv.fieldKey ',
        '         ORDER BY rv.lastModifiedDate DESC, rv.candidateTestId DESC) AS valueRank ',
        '     FROM tmp_dynamic_report_values rv',
        '   ) rankedValues WHERE valueRank = 1',
        ' ) v ',
        ' ON v.candidateId = b.candidateId ',
        ' AND v.revisitId <=> b.revisitId ',
        ' GROUP BY ',
        'b.campIdPrefix, b.campName, b.candidateId, ',
        'b.registraionId, b.candidateName, b.gender, b.age, b.revisitId ',
        ' ORDER BY b.candidateId, b.revisitId'
    );

    SET @dynamic_screening_sql = v_sql;

    PREPARE dynamic_screening_stmt FROM @dynamic_screening_sql;
    SET v_prepared = TRUE;
    EXECUTE dynamic_screening_stmt;
    DEALLOCATE PREPARE dynamic_screening_stmt;
    SET v_prepared = FALSE;
 
    DROP TEMPORARY TABLE IF EXISTS tmp_dynamic_report_base;
    DROP TEMPORARY TABLE IF EXISTS tmp_dynamic_latest_test;
    DROP TEMPORARY TABLE IF EXISTS tmp_dynamic_json_values;
    DROP TEMPORARY TABLE IF EXISTS tmp_dynamic_report_values;
END