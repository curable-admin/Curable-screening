import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './QuestionnaireSetup.css';
import Header1 from './Header1';
import axios from 'axios';
import config from '../config';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft } from '@fortawesome/free-solid-svg-icons';

interface SubDiseaseType {
    id: number;
    description: string;
    isRecordDeleted?: boolean;
}

interface DiseaseType {
    id?: number;
    diseaseType: string;
    isRecordDeleted?: boolean;
    subDiseaseTypes: SubDiseaseType[];
}

interface Specialty {
    specialtyId: number | null;
    name: string;
}

interface SpecialtyApiResponse {
    id?: number;
    specialtyId?: number;
    name?: string;
    description?: string;
    diseaseType?: string;
}

interface AddedQuestion {
    id: number;
    text: string;
    answerType: string;
    answers: string[];
    required: boolean;
    followUps: FollowUpQuestion[];
}

interface FollowUpQuestion {
    id: number;
    text: string;
    answerType: string;
    answers: string[];
    required: boolean;
    triggerValue: string;
    followUps: FollowUpQuestion[];
}

interface ExistingTestMetric {
    testName: string;
    subtestName?: string;
    condition?: Array<{ enabledField: string; triggerValue: string }>;
    valueType: string;
    values?: string[];
    isMandatory?: boolean;
}

interface ExistingQuestionnaireTest {
    id: number;
    name: string;
    description: string;
    diseaseTestId?: number | null;
    diseaseMasterId?: number | null;
    hospitalId?: number;
    gender?: string;
    clinical?: boolean | null;
    condition?: string;
    defalutTest?: boolean | null;
    testMetrics?: { params?: ExistingTestMetric[] };
    eligibilityMetrics?: { params?: ExistingTestMetric[] };
}

type RetirementTarget =
    | { type: 'specialty'; id: number; name: string; screeningCount?: number }
    | { type: 'screening'; id: number; name: string };

const questionnaireName = (description: string) => description.replace(/\s+screening$/i, '');

interface QuestionnaireSetupProps {
    onClose?: () => void;
}

const QuestionnaireSetup: React.FC<QuestionnaireSetupProps> = ({ onClose }) => {
    const navigate = useNavigate();
    const handleClose = onClose ?? (() => navigate('/HomePage'));
    const [showCreateQuestionnaire, setShowCreateQuestionnaire] = useState(false);
    const [showScreeningSetup, setShowScreeningSetup] = useState(false);
    const [specialties, setSpecialties] = useState<Specialty[]>([]);
    const [selectedSpecialty, setSelectedSpecialty] = useState<Specialty | null>(null);
    const [otherSpecialtyName, setOtherSpecialtyName] = useState('');
    // Keep this API value for the questionnaire create POST request in the final step.
    const [specialtyId, setSpecialtyId] = useState<number | null>(null);
    const [screeningName, setScreeningName] = useState('');
    const [screeningFor, setScreeningFor] = useState('');
    const [ageFrom, setAgeFrom] = useState('');
    const [ageTo, setAgeTo] = useState('');
    const [showQuestionsSetup, setShowQuestionsSetup] = useState(false);
    const [showQuestionEditor, setShowQuestionEditor] = useState(false);
    const [showClinicalLevel, setShowClinicalLevel] = useState(false);
    const [showClinicalQuestions, setShowClinicalQuestions] = useState(false);
    const [showReferralEditor, setShowReferralEditor] = useState(false);
    const [showReview, setShowReview] = useState(false);
    const [clinicalLevel, setClinicalLevel] = useState<'Yes' | 'No'>('No');
    const [addedQuestions, setAddedQuestions] = useState<AddedQuestion[]>([]);
    const [clinicalQuestions, setClinicalQuestions] = useState<AddedQuestion[]>([]);
    const [questionText, setQuestionText] = useState('');
    const [answerType, setAnswerType] = useState('Yes / No');
    const [mustBeAnswered, setMustBeAnswered] = useState(true);
    const [answerOptions, setAnswerOptions] = useState<string[]>(['']);
    const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null);
    const [questionEditorScope, setQuestionEditorScope] = useState<'screening' | 'clinical'>('screening');
    const [draftFollowUps, setDraftFollowUps] = useState<FollowUpQuestion[]>([]);
    const [showFollowUpEditor, setShowFollowUpEditor] = useState(false);
    const [followUpTrigger, setFollowUpTrigger] = useState('');
    const [followUpParentId, setFollowUpParentId] = useState<number | null>(null);
    const [followUpDepth, setFollowUpDepth] = useState<1 | 2>(1);
    const [followUpText, setFollowUpText] = useState('');
    const [followUpAnswerType, setFollowUpAnswerType] = useState('Yes / No');
    const [followUpAnswers, setFollowUpAnswers] = useState<string[]>(['']);
    const [followUpRequired, setFollowUpRequired] = useState(true);
    const [editingFollowUpId, setEditingFollowUpId] = useState<number | null>(null);
    const [referralAnswerType, setReferralAnswerType] = useState<'Choose one' | 'Choose many'>('Choose one');
    const [referralAnswers, setReferralAnswers] = useState<string[]>(['']);
    const [diseaseTypes, setDiseaseTypes] = useState<DiseaseType[]>([]);
    const [isLoadingQuestionnaires, setIsLoadingQuestionnaires] = useState(false);
    const [questionnaireError, setQuestionnaireError] = useState('');
    const [isSavingQuestionnaire, setIsSavingQuestionnaire] = useState(false);
    const [saveMessage, setSaveMessage] = useState('');
    const [screeningQuestionsError, setScreeningQuestionsError] = useState('');
    const [clinicalQuestionsError, setClinicalQuestionsError] = useState('');
    const [referralError, setReferralError] = useState('');
    const [clinicalLevelError, setClinicalLevelError] = useState('');
    const [showSaveSuccess, setShowSaveSuccess] = useState(false);
    const [questionnaireReloadKey, setQuestionnaireReloadKey] = useState(0);
    const [showExistingDetails, setShowExistingDetails] = useState(false);
    const [isLoadingExisting, setIsLoadingExisting] = useState(false);
    const [existingScreeningId, setExistingScreeningId] = useState<number | null>(null);
    const [existingClinicalId, setExistingClinicalId] = useState<number | null>(null);
    const [existingScreeningDiseaseTestId, setExistingScreeningDiseaseTestId] = useState<number | null>(null);
    const [existingClinicalDiseaseTestId, setExistingClinicalDiseaseTestId] = useState<number | null>(null);
    const [existingScreeningDefaultTest, setExistingScreeningDefaultTest] = useState(false);
    const [existingClinicalDefaultTest, setExistingClinicalDefaultTest] = useState(false);
    const [originalClinicalEnabled, setOriginalClinicalEnabled] = useState<boolean | null>(null);
    const [isCheckingClinicalPending, setIsCheckingClinicalPending] = useState(false);
    const [existingSubDiseaseTypeId, setExistingSubDiseaseTypeId] = useState<number | null>(null);
    const [isRegistrationFlow, setIsRegistrationFlow] = useState(false);
    const [retireDialog, setRetireDialog] = useState<RetirementTarget | null>(null);
    const [isUpdatingRetirement, setIsUpdatingRetirement] = useState(false);
    const [retirementError, setRetirementError] = useState('');
    const lastLoadedKeyRef = useRef<number | null>(null);

    useEffect(() => {
        // Prevent duplicate initial API call caused by React 18 StrictMode double-mount in dev.
        if (lastLoadedKeyRef.current === questionnaireReloadKey) return;
        lastLoadedKeyRef.current = questionnaireReloadKey;

        const fetchDiseaseTypes = async () => {
            const hospitalId = localStorage.getItem('hospitalId');
            const token = localStorage.getItem('token');

            if (!hospitalId) {
                setQuestionnaireError('Hospital information is unavailable. Please sign in again.');
                return;
            }

            setIsLoadingQuestionnaires(true);
            setQuestionnaireError('');
            try {
                const response = await axios.get<DiseaseType[]>(
                    `${config.appURL}/curable/diseasetypesQuestionnaire/hospital/${hospitalId}`,
                    { headers: token ? { Authorization: `Bearer ${token}` } : undefined }
                );
                setDiseaseTypes(response.data);
            } catch (error) {
                console.error('Unable to load questionnaire disease types:', error);
                setQuestionnaireError('Unable to load questionnaires. Please try again.');
            } finally {
                setIsLoadingQuestionnaires(false);
            }
        };

        fetchDiseaseTypes();
    }, [questionnaireReloadKey]);

    useEffect(() => {
        if (!showCreateQuestionnaire) return;
        const fetchSpecialties = async () => {
            const token = localStorage.getItem('token');
            try {
                const response = await axios.get<SpecialtyApiResponse[]>(
                    `${config.appURL}/curable/diseasemaster`,
                    { headers: token ? { Authorization: `Bearer ${token}` } : undefined }
                );
                const apiSpecialties = response.data
                    .map((item) => ({
                        specialtyId: item.specialtyId ?? item.id ?? null,
                        name: item.name ?? item.description ?? item.diseaseType ?? '',
                    }))
                    .filter((item) => item.name && !/^registration\s+questions?$/i.test(item.name.trim()));
                setSpecialties([...apiSpecialties, { specialtyId: null, name: 'Other specialty' }]);
            } catch (error) {
                console.error('Unable to load specialties:', error);
                setSpecialties([{ specialtyId: null, name: 'Other specialty' }]);
            }
        };
        fetchSpecialties();
    }, [showCreateQuestionnaire]);

    const questionnaireTitle = screeningName.trim() || 'New screening';
    const isOtherSpecialty = selectedSpecialty?.specialtyId === null && selectedSpecialty?.name === 'Other specialty';
    const selectedSpecialtyLabel = isOtherSpecialty && otherSpecialtyName.trim()
        ? otherSpecialtyName.trim()
        : selectedSpecialty?.name || '';
    const isScreeningReadOnly = existingScreeningDefaultTest;
    const isClinicalReadOnly = existingClinicalDefaultTest;
    const isAllReadOnly = isScreeningReadOnly && (clinicalLevel === 'No' || isClinicalReadOnly);
    const isQuestionEditorReadOnly = questionEditorScope === 'clinical'
        ? isClinicalReadOnly
        : isScreeningReadOnly;

    const getGender = () => {
        if (screeningFor === 'Women only') return 'FEMALE';
        if (screeningFor === 'Men only') return 'MALE';
        return 'ALL';
    };

    const getQuestionValues = (question: AddedQuestion | FollowUpQuestion) => {
        if (question.answerType === 'Yes / No') return ['Yes', 'No'];
        if (question.answerType === 'Choose one' || question.answerType === 'Choose many') {
            return question.answers;
        }
        return [];
    };

    const getValueType = (answerType: string) => {
        if (answerType === 'Choose many') return 'Multi Select';
        if (answerType === 'Date') return 'Date';
        if (answerType === 'Text') return 'Input';
        if (answerType === 'Number') return 'Number';
        return 'SingleSelect';
    };

    const toAnswerType = (metric: ExistingTestMetric) => {
        if (metric.valueType === 'Multi Select') return 'Choose many';
        if (metric.valueType === 'Input') return 'Text';
        if (metric.valueType === 'Date') return 'Date';
        if (metric.valueType === 'Number') return 'Number';
        if (metric.values?.includes('Not now')) return 'Yes / No';
        if (metric.values?.length === 2 && metric.values.includes('Yes') && metric.values.includes('No')) return 'Yes / No';
        return 'Choose one';
    };

    const buildExistingQuestions = (params: ExistingTestMetric[], skipFirst: boolean): AddedQuestion[] => {
        const metrics = (skipFirst ? params.slice(1) : params).filter((metric) => metric.testName !== 'Referred for' && metric.testName !== 'Referral');
        const byParent = (parentName: string, trigger = ''): FollowUpQuestion[] => metrics
            .filter((metric) => (metric.subtestName || 'NONE') === parentName)
            .map((metric, index) => ({
                id: Date.now() + index + Math.floor(Math.random() * 1000),
                text: metric.testName,
                answerType: toAnswerType(metric),
                answers: metric.values || [],
                required: metric.isMandatory ?? true,
                triggerValue: trigger,
                followUps: (metric.condition || []).flatMap((condition) => byParent(metric.testName, condition.triggerValue).filter((item) => item.text === condition.enabledField)),
            }));
        return metrics.filter((metric) => (metric.subtestName || 'NONE') === 'NONE').map((metric, index) => ({
            id: Date.now() + index,
            text: metric.testName,
            answerType: toAnswerType(metric),
            answers: metric.values || [],
            required: metric.isMandatory ?? true,
            followUps: (metric.condition || []).flatMap((condition) => byParent(metric.testName, condition.triggerValue).filter((item) => item.text === condition.enabledField)),
        }));
    };

    const isRegistrationDiseaseType = (name: string) =>
        /^registration\s+questions?$/i.test((name || '').trim());

    const openExistingQuestionnaire = async (subDiseaseType: SubDiseaseType, specialtyName: string) => {
        const token = localStorage.getItem('token');
        setIsLoadingExisting(true);
        setQuestionnaireError('');
        try {
            const { data } = await axios.get<ExistingQuestionnaireTest[]>(`${config.appURL}/curable/candidatetest/subDisease/${subDiseaseType.id}`, { headers: token ? { Authorization: `Bearer ${token}` } : undefined });
            const screening = data.find((item) => item.name === 'ELIGIBILE' || item.name === 'SCREENING') || data[0];
            const clinical = data.find((item) => item.name === 'CLINICAL');
            if (!screening) throw new Error('No questionnaire found');
            const isReg = isRegistrationDiseaseType(specialtyName) || isRegistrationDiseaseType(screening.description) || screening.name === 'ELIGIBILE';
            const screeningParams = (isReg ? screening.eligibilityMetrics?.params : undefined) || screening.testMetrics?.params || [];
            const skipFirstScreeningParam = isReg
                ? /examination$/i.test((screeningParams[0]?.testName || '').trim())
                : true;
            setIsRegistrationFlow(isReg);
            setSelectedSpecialty({ specialtyId: screening.diseaseMasterId ?? null, name: specialtyName });
            setSpecialtyId(screening.diseaseMasterId ?? null);
            setScreeningName(questionnaireName(screening.description));
            setScreeningFor(screening.gender === 'MALE' ? 'Men only' : screening.gender === 'FEMALE' ? 'Women only' : 'Everyone');
            const [from = '', to = ''] = (screening.condition || '').split('-');
            setAgeFrom(from); setAgeTo(to);
            setAddedQuestions(buildExistingQuestions(screeningParams, skipFirstScreeningParam));
            setClinicalQuestions(buildExistingQuestions(clinical?.testMetrics?.params || [], true));
            
            // Extract "Referred for" values from screening testMetrics
            const screeningMetrics = screeningParams;
            const referredForMetric = screeningMetrics.find(
                (metric) => (metric.testName || '').trim().toLowerCase() === 'referred for'
            );
            const hasClinicalReferral = screeningMetrics.some(
                (metric) => (metric.testName || '').trim().toLowerCase() === 'referral'
            );
            setOriginalClinicalEnabled(Boolean(screening.clinical));
            setClinicalLevel(isReg ? 'No' : (screening.clinical || Boolean(clinical) || hasClinicalReferral ? 'Yes' : 'No'));
            if (referredForMetric) {
                setReferralAnswers(referredForMetric.values || ['']);
                setReferralAnswerType(referredForMetric.valueType === 'Multi Select' ? 'Choose many' : 'Choose one');
            } else {
                setReferralAnswers(['']);
                setReferralAnswerType('Choose one');
            }
            
            setExistingScreeningId(screening.id);
            setExistingClinicalId(clinical?.id ?? null);
            setExistingScreeningDiseaseTestId(screening.diseaseTestId ?? null);
            setExistingClinicalDiseaseTestId(clinical?.diseaseTestId ?? null);
            setExistingScreeningDefaultTest(Boolean(screening.defalutTest));
            setExistingClinicalDefaultTest(Boolean(clinical?.defalutTest));
            setExistingSubDiseaseTypeId(subDiseaseType.id);
            if (isReg) {
                setShowQuestionsSetup(true);
            } else {
                setShowExistingDetails(true);
            }
        } catch (error) {
            console.error('Unable to load questionnaire:', error);
            setQuestionnaireError('Unable to load this questionnaire. Please try again.');
        } finally { setIsLoadingExisting(false); }
    };

    const handleSaveQuestionnaire = async () => {
        if (isAllReadOnly) return;
        const hospitalId = Number(localStorage.getItem('hospitalId'));
        const token = localStorage.getItem('token');
        const ageCondition = ageFrom || ageTo ? `${ageFrom}-${ageTo}` : '';
        const toMetricParam = (question: AddedQuestion | FollowUpQuestion, subtestName = 'NONE') => ({
            values: getQuestionValues(question),
            testName: question.text,
            condition: question.followUps.map((followUp) => ({ enabledField: followUp.text, triggerValue: followUp.triggerValue })),
            valueType: getValueType(question.answerType),
            isMandatory: question.required,
            subtestName,
            selectedValues: [],
        });
        const flattenQuestionParams = (questions: Array<AddedQuestion | FollowUpQuestion>, parentName = 'NONE'): any[] =>
            questions.flatMap((question) => [
                toMetricParam(question, parentName),
                ...flattenQuestionParams(question.followUps, question.text),
            ]);
        const metricsPayload = {
            params: [
                ...(isRegistrationFlow ? [] : [{
                    values: ['Yes', 'No', 'Not now'],
                    testName: `${questionnaireTitle} Examination`,
                    condition: [
                        ...addedQuestions.map((question) => ({ enabledField: question.text, triggerValue: 'Yes' })),
                        ...(clinicalLevel === 'Yes' ? [{ enabledField: 'Referral', triggerValue: 'Yes' }] : []),
                    ],
                    valueType: 'SingleSelect',
                    isMandatory: true,
                    subtestName: 'NONE',
                    selectedValues: [],
                }]),
                ...flattenQuestionParams(addedQuestions),
                ...(!isRegistrationFlow && clinicalLevel === 'Yes' ? [{
                    values: ['Yes', 'No'],
                    testName: 'Referral',
                    condition: [{
                        enabledField: 'Referred for',
                        triggerValue: 'Yes',
                    }],
                    valueType: 'SingleSelect',
                    isMandatory: true,
                    subtestName: 'NONE',
                    selectedValues: [],
                }, {
                    values: referralAnswers.filter(Boolean),
                    testName: 'Referred for',
                    condition: [],
                    valueType: referralAnswerType === 'Choose many' ? 'Multi Select' : 'SingleSelect',
                    isMandatory: true,
                    subtestName: 'Referral',
                    selectedValues: [],
                }] : []),
            ],
            repeat: false,
            repeatlabel: 'string',
        };
        const payload = [{
            condition: isRegistrationFlow ? '' : ageCondition,
            defalutTest: existingScreeningDefaultTest,
            description: isRegistrationFlow ? (screeningName.trim() || 'Registration Question') : `${questionnaireTitle} Screening`,
            diseaseMasterId: specialtyId ?? null,
            dieaseMasterDescription: isOtherSpecialty ? otherSpecialtyName.trim() : null,
            diseaseTestId: existingScreeningDiseaseTestId,
            gender: isRegistrationFlow ? 'MALE' : getGender(),
            hospitalId,
            id: existingScreeningId,
            name: isRegistrationFlow ? 'ELIGIBILE' : 'SCREENING',
            stage: isRegistrationFlow ? 'Registration Question' : `${questionnaireTitle} Clinical`,
            nextStage: isRegistrationFlow ? 'Registration Question' : `${questionnaireTitle} Clinical`,
            clinical: isRegistrationFlow ? false : clinicalLevel === 'Yes',
            ...(isRegistrationFlow ? { eligibilityMetrics: metricsPayload } : { testMetrics: metricsPayload }),
        },
        ...(clinicalLevel === 'Yes' ? [{
            condition: ageCondition,
            defalutTest: existingClinicalDefaultTest,
            description: `${questionnaireTitle} Clinical`,
            diseaseMasterId: specialtyId ?? null,
            dieaseMasterDescription: isOtherSpecialty ? otherSpecialtyName.trim() : null,
            diseaseTestId: existingClinicalDiseaseTestId,
            gender: getGender(),
            hospitalId,
            id: existingClinicalId,
            name: 'CLINICAL',
            stage: `${questionnaireTitle} Clinical`,
            nextStage: `${questionnaireTitle} Clinical`,
            clinical: true,
            testMetrics: {
                params: [
                    {
                        values: ['Yes', 'No'],
                        testName: `${questionnaireTitle} Clinical Evaluation`,
                        condition: clinicalQuestions.map((question) => ({
                            enabledField: question.text,
                            triggerValue: 'Yes',
                        })),
                        valueType: 'SingleSelect',
                        isMandatory: true,
                        subtestName: 'NONE',
                        selectedValues: [],
                    },
                    ...flattenQuestionParams(clinicalQuestions),
                ],
                repeat: false,
                repeatlabel: 'string',
            },
        }] : [])];

        setIsSavingQuestionnaire(true);
        setSaveMessage('');
        try {
            const response = await axios.post(`${config.appURL}/curable/saveQuestionare`, payload, {
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
            });
            if (response.status === 200 && response.data === true) {
                setShowSaveSuccess(true);
            } else {
                setSaveMessage('Unable to save questionnaire. Please try again.');
            }
        } catch (error) {
            console.error('Unable to save questionnaire:', error);
            setSaveMessage('Unable to save questionnaire. Please try again.');
        } finally {
            setIsSavingQuestionnaire(false);
        }
    };

    // Clear every field that an existing questionnaire can populate, so a brand
    // new questionnaire never inherits data from a previously opened record.
    const resetQuestionnaireData = () => {
        setSelectedSpecialty(null);
        setSpecialtyId(null);
        setOtherSpecialtyName('');
        setScreeningName('');
        setScreeningFor('');
        setAgeFrom('');
        setAgeTo('');
        setClinicalLevel('No');
        setAddedQuestions([]);
        setClinicalQuestions([]);
        setReferralAnswerType('Choose one');
        setReferralAnswers(['']);
        setQuestionText('');
        setAnswerType('Yes / No');
        setMustBeAnswered(true);
        setAnswerOptions(['']);
        setEditingQuestionId(null);
        setQuestionEditorScope('screening');
        setDraftFollowUps([]);
        setShowFollowUpEditor(false);
        setFollowUpTrigger('');
        setFollowUpParentId(null);
        setFollowUpDepth(1);
        setFollowUpText('');
        setFollowUpAnswerType('Yes / No');
        setFollowUpAnswers(['']);
        setFollowUpRequired(true);
        setEditingFollowUpId(null);
        setScreeningQuestionsError('');
        setClinicalQuestionsError('');
        setReferralError('');
        setClinicalLevelError('');
        setSaveMessage('');
        setExistingScreeningId(null);
        setExistingClinicalId(null);
        setExistingScreeningDiseaseTestId(null);
        setExistingClinicalDiseaseTestId(null);
        setExistingScreeningDefaultTest(false);
        setExistingClinicalDefaultTest(false);
        setOriginalClinicalEnabled(null);
        setExistingSubDiseaseTypeId(null);
        setIsRegistrationFlow(false);
        setRetirementError('');
    };

    // Returning to the list ends the active draft. An existing questionnaire
    // can fill every field in this component, so those values must be cleared
    // before the next Create journey begins.
    const returnToQuestionnaireList = () => {
        resetQuestionnaireData();
        setShowCreateQuestionnaire(false);
        setShowScreeningSetup(false);
        setShowQuestionsSetup(false);
        setShowQuestionEditor(false);
        setShowClinicalLevel(false);
        setShowClinicalQuestions(false);
        setShowReferralEditor(false);
        setShowReview(false);
        setShowFollowUpEditor(false);
        setShowSaveSuccess(false);
        setShowExistingDetails(false);
    };

    const renderRetireDialog = () => {
        if (!retireDialog) return null;

        const isSpecialty = retireDialog.type === 'specialty';
        const title = isSpecialty
            ? `Retire ${retireDialog.name}?`
            : `Retire ${retireDialog.name} screening?`;
        const description = isSpecialty
            ? `All ${retireDialog.screeningCount} screening${retireDialog.screeningCount === 1 ? '' : 's'} in this specialty will be greyed out and no longer offered at your clinics. Past screenings and reports are kept. You can restore it later.`
            : 'This screening will be greyed out and no longer offered at your clinics. Past screenings and reports are kept. You can restore it later.';

        return (
            <div className="retire-dialog-backdrop" role="presentation">
                <section className="retire-dialog" role="dialog" aria-modal="true" aria-labelledby="retire-dialog-title">
                    <h2 id="retire-dialog-title">{title}</h2>
                    <p>{description}</p>
                    {retirementError && <p className="retirement-dialog-error">{retirementError}</p>}
                    <button type="button" className="questionnaire-create-button" disabled={isUpdatingRetirement} onClick={() => handleRetireOrRestore(retireDialog, true)}>{isUpdatingRetirement ? 'Updating...' : 'Retire'}</button>
                    <button type="button" className="questionnaire-back-button" disabled={isUpdatingRetirement} onClick={() => { setRetirementError(''); setRetireDialog(null); }}>Cancel</button>
                </section>
            </div>
        );
    };

    const handleRetireOrRestore = async (target: RetirementTarget, isRetire: boolean) => {
        const token = localStorage.getItem('token');
        setIsUpdatingRetirement(true);
        setRetirementError('');
        try {
            const response = await axios.post(`${config.appURL}/curable/RetireOrRestore`, null, {
                params: {
                    [target.type === 'specialty' ? 'diseaseMasterId' : 'diseaseTestMasterId']: target.id,
                    isRetire,
                },
                headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            });
            if (response.status === 200 && response.data === false) {
                if (target.type === 'screening') {
                    setRetirementError(`Can't retire yet: ${target.name} has screenings saved but not finished. Finish them first.`);
                } else {
                    const specialty = diseaseTypes.find((dt) => dt.id === target.id);
                    const names = specialty?.subDiseaseTypes
                        ?.filter((sdt) => !sdt.isRecordDeleted)
                        ?.map((sdt) => questionnaireName(sdt.description))
                        ?.filter(Boolean) ?? [];
                    const nameList = names.length > 0 ? names.join(', ') : target.name;
                    setRetirementError(`Can't retire yet: ${nameList} has screenings saved but not finished. Finish them first.`);
                }
                return;
            }
            if (response.data !== true) {
                setRetirementError(`Unable to ${isRetire ? 'retire' : 'restore'} this ${target.type === 'specialty' ? 'specialty' : 'screening'}. Please try again.`);
                return;
            }
            setRetireDialog(null);
            setQuestionnaireReloadKey((key) => key + 1);
        } catch (error) {
            console.error(`Unable to ${isRetire ? 'retire' : 'restore'} questionnaire item:`, error);
            setRetirementError(`Unable to ${isRetire ? 'retire' : 'restore'} this ${target.type === 'specialty' ? 'specialty' : 'screening'}. Please try again.`);
        } finally {
            setIsUpdatingRetirement(false);
        }
    };

    const handleClinicalLevelNext = async () => {
        setClinicalLevelError('');

        if (clinicalLevel === 'Yes') {
            setShowClinicalLevel(false);
            setShowClinicalQuestions(true);
            return;
        }

        const mustCheckClinicalPending = existingScreeningId !== null
            && originalClinicalEnabled === true
            && existingScreeningDiseaseTestId !== null;

        if (!mustCheckClinicalPending) {
            setShowReview(true);
            return;
        }

        const token = localStorage.getItem('token');
        setIsCheckingClinicalPending(true);
        try {
            const response = await axios.get(`${config.appURL}/curable/isClinicalPending`, {
                params: { diseaseTestMasterId: existingScreeningDiseaseTestId },
                headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            });
            if (response.data === true) {
                setShowReview(true);
            } else {
                setClinicalLevelError('Clinical is pending so please finish it');
            }
        } catch (error) {
            console.error('Unable to check clinical pending status:', error);
            setClinicalLevelError('Clinical is pending so please finish it');
        } finally {
            setIsCheckingClinicalPending(false);
        }
    };

    const renderSteps = (activeStep: number) => {
        const steps = ['Specialty', 'Screening', 'Questions', 'Clinical level', 'Clinical questions', 'Review'];
        return (
            <div className="questionnaire-steps" aria-label="Questionnaire creation steps">
                {steps.map((step, index) => {
                    const stepNumber = index + 1;
                    const isSkippedClinicalQuestions = stepNumber === 5 && clinicalLevel === 'No';
                    const state = stepNumber === activeStep ? 'active' : stepNumber < activeStep && !isSkippedClinicalQuestions ? 'completed' : '';
                    return <span key={step} className={state}>{stepNumber}. {step}</span>;
                })}
            </div>
        );
    };

    const renderReviewControl = (question: FollowUpQuestion) => {
        if (question.answerType === 'Choose many') {
            return <div className="review-checkboxes">{question.answers.map((answer) => <label key={answer}><input type="checkbox" /> {answer}</label>)}</div>;
        }
        if (question.answerType === 'Choose one' || question.answerType === 'Yes / No') {
            const values = question.answerType === 'Yes / No' ? ['Yes', 'No'] : question.answers;
            return <select defaultValue=""><option value="" disabled>Select an option</option>{values.map((answer) => <option key={answer}>{answer}</option>)}</select>;
        }
        return <input readOnly placeholder={question.answerType} />;
    };

    const renderReviewFollowUps = (followUps: FollowUpQuestion[]): React.ReactNode => followUps.map((followUp) => (
        <div className="review-follow-up" key={followUp.id}>
            <p>If {followUp.triggerValue}</p>
            <label>{followUp.text}{followUp.required && <b> *</b>}</label>
            {renderReviewControl(followUp)}
            {followUp.followUps.length > 0 && <div className="review-follow-up-children">{renderReviewFollowUps(followUp.followUps)}</div>}
        </div>
    ));

    const addFollowUpToDraft = (followUp: FollowUpQuestion) => {
        const addToParent = (items: FollowUpQuestion[]): FollowUpQuestion[] => {
            if (followUpParentId === null) return [...items, followUp];
            return items.map((item) => item.id === followUpParentId
                ? { ...item, followUps: [...item.followUps, followUp] }
                : { ...item, followUps: addToParent(item.followUps) });
        };
        setDraftFollowUps(addToParent);
    };

    const updateDraftFollowUp = (id: number, update: (followUp: FollowUpQuestion) => FollowUpQuestion) => {
        const updateItems = (items: FollowUpQuestion[]): FollowUpQuestion[] => items.map((item) =>
            item.id === id ? update(item) : { ...item, followUps: updateItems(item.followUps) }
        );
        setDraftFollowUps(updateItems);
    };

    const removeDraftFollowUp = (id: number) => {
        const removeFromItems = (items: FollowUpQuestion[]): FollowUpQuestion[] => items
            .filter((item) => item.id !== id)
            .map((item) => ({ ...item, followUps: removeFromItems(item.followUps) }));
        setDraftFollowUps(removeFromItems);
    };

    if (showFollowUpEditor) {
        const isEditingFollowUp = editingFollowUpId !== null;
        const needsOptions = followUpAnswerType === 'Choose one' || followUpAnswerType === 'Choose many';
        const nestedValues = followUpAnswerType === 'Yes / No' ? ['Yes', 'No'] : followUpAnswers.filter(Boolean);
        const canNestFollowUp = followUpDepth === 1 && ['Yes / No', 'Choose one', 'Choose many'].includes(followUpAnswerType);
        const findFollowUp = (items: FollowUpQuestion[], id: number | null): FollowUpQuestion | undefined => {
            for (const item of items) {
                if (item.id === id) return item;
                const nested = findFollowUp(item.followUps, id);
                if (nested) return nested;
            }
            return undefined;
        };
        const editedFollowUp = findFollowUp(draftFollowUps, editingFollowUpId);
        const returnToPreviousFollowUp = () => {
            if (followUpDepth === 2 && followUpParentId !== null) {
                const parent = findFollowUp(draftFollowUps, followUpParentId);
                if (parent) {
                    setEditingFollowUpId(parent.id);
                    setFollowUpTrigger(parent.triggerValue);
                    setFollowUpParentId(null);
                    setFollowUpDepth(1);
                    setFollowUpText(parent.text);
                    setFollowUpAnswerType(parent.answerType);
                    setFollowUpAnswers(parent.answers.length ? parent.answers : ['']);
                    setFollowUpRequired(parent.required);
                    return;
                }
            }
            setEditingFollowUpId(null);
            setShowFollowUpEditor(false);
        };
        const saveParentAndStartNested = (triggerValue: string) => {
            if (isQuestionEditorReadOnly || !followUpText.trim()) return;
            const parentId = editingFollowUpId ?? Date.now();
            if (editingFollowUpId !== null) {
                updateDraftFollowUp(parentId, (followUp) => ({ ...followUp, text: followUpText.trim(), answerType: followUpAnswerType, answers: needsOptions ? followUpAnswers.filter(Boolean) : [], required: followUpRequired }));
            } else {
                addFollowUpToDraft({ id: parentId, text: followUpText.trim(), answerType: followUpAnswerType, answers: needsOptions ? followUpAnswers.filter(Boolean) : [], required: followUpRequired, triggerValue: followUpTrigger, followUps: [] });
            }
            setFollowUpParentId(parentId);
            setEditingFollowUpId(null);
            setFollowUpTrigger(triggerValue);
            setFollowUpDepth(2);
            setFollowUpText('');
            setFollowUpAnswerType('Yes / No');
            setFollowUpAnswers(['']);
            setFollowUpRequired(true);
        };
        return (
            <div className="questionnaire-home-page">
                <Header1 />
                <main className="questionnaire-home-content questionnaire-create-content follow-up-editor">
                    <h2>{isQuestionEditorReadOnly ? 'View follow-up' : isEditingFollowUp ? 'Edit follow-up' : 'New follow-up'}</h2>
                    <p className="follow-up-trigger">Asked only when the selected answer is <strong>{followUpTrigger}</strong></p>
                    <div className="screening-field"><label>Follow-up question</label><input value={followUpText} disabled={isQuestionEditorReadOnly} onChange={(event) => { if (!isQuestionEditorReadOnly) setFollowUpText(event.target.value); }} placeholder="Type the follow-up question" /></div>
                    <div className="screening-field"><label>Answer type</label><div className="question-answer-types">{['Yes / No', 'Choose one', 'Choose many', 'Number', 'Text', 'Date'].map((type) => <button key={type} type="button" disabled={isQuestionEditorReadOnly} className={followUpAnswerType === type ? 'selected' : ''} onClick={() => { if (!isQuestionEditorReadOnly) setFollowUpAnswerType(type); }}>{type}</button>)}</div></div>
                    {needsOptions && <div className="screening-field"><label>Answers, one per line</label><textarea value={followUpAnswers.join('\n')} disabled={isQuestionEditorReadOnly} onChange={(event) => { if (!isQuestionEditorReadOnly) setFollowUpAnswers(event.target.value.split('\n')); }} placeholder={'Answer 1\nAnswer 2'} /></div>}
                    {canNestFollowUp && (
                        <div className="screening-field nested-answer-list">
                            <label>Answers, and what to ask next</label>
                            <div className="question-option-list">
                                {nestedValues.map((value) => <React.Fragment key={value}>
                                    <div className="question-option-row"><strong>{value}</strong><button type="button" className="follow-up-link" disabled={isQuestionEditorReadOnly || !followUpText.trim()} onClick={() => saveParentAndStartNested(value)}>+ Follow-up</button></div>
                                    {editedFollowUp?.followUps.filter((nested) => nested.triggerValue === value).map((nested) => (
                                        <div className="saved-follow-up-child" key={nested.id}>
                                            <span className="saved-follow-up-arrow">→</span>
                                            <div className="saved-follow-up-copy"><strong>{nested.text}</strong><small>{nested.answerType} · {nested.required ? 'required' : 'optional'}</small></div>
                                            <button type="button" className="saved-follow-up-edit" onClick={() => { setEditingFollowUpId(nested.id); setFollowUpTrigger(nested.triggerValue); setFollowUpParentId(editedFollowUp.id); setFollowUpDepth(2); setFollowUpText(nested.text); setFollowUpAnswerType(nested.answerType); setFollowUpAnswers(nested.answers.length ? nested.answers : ['']); setFollowUpRequired(nested.required); }}>{isQuestionEditorReadOnly ? 'View' : 'Edit'}</button>
                                        </div>
                                    ))}
                                </React.Fragment>)}
                            </div>
                        </div>
                    )}
                    <label className="required-question-toggle"><input type="checkbox" checked={followUpRequired} disabled={isQuestionEditorReadOnly} onChange={(event) => { if (!isQuestionEditorReadOnly) setFollowUpRequired(event.target.checked); }} /><span>Must be answered</span></label>
                    <div className="questionnaire-create-actions"><button type="button" className="questionnaire-back-button" onClick={returnToPreviousFollowUp}>{isQuestionEditorReadOnly ? 'Close' : 'Cancel'}</button><button type="button" className="questionnaire-create-button" disabled={isQuestionEditorReadOnly || !followUpText.trim()} onClick={() => {
                        if (isQuestionEditorReadOnly) return;
                        if (isEditingFollowUp) {
                            updateDraftFollowUp(editingFollowUpId!, (followUp) => ({ ...followUp, text: followUpText.trim(), answerType: followUpAnswerType, answers: needsOptions ? followUpAnswers.filter(Boolean) : [], required: followUpRequired }));
                        } else {
                            addFollowUpToDraft({ id: Date.now(), text: followUpText.trim(), answerType: followUpAnswerType, answers: needsOptions ? followUpAnswers.filter(Boolean) : [], required: followUpRequired, triggerValue: followUpTrigger, followUps: [] });
                        }
                        if (followUpDepth === 2 && followUpParentId !== null) {
                            const parent = findFollowUp(draftFollowUps, followUpParentId);
                            if (parent) {
                                setEditingFollowUpId(parent.id);
                                setFollowUpTrigger(parent.triggerValue);
                                setFollowUpParentId(null);
                                setFollowUpDepth(1);
                                setFollowUpText(parent.text);
                                setFollowUpAnswerType(parent.answerType);
                                setFollowUpAnswers(parent.answers.length ? parent.answers : ['']);
                                setFollowUpRequired(parent.required);
                                return;
                            }
                        }
                        setEditingFollowUpId(null); setShowFollowUpEditor(false);
                    }}>{isEditingFollowUp ? 'Save' : 'Add'}</button></div>
                    {isEditingFollowUp && <button type="button" className="remove-follow-up-button" disabled={isQuestionEditorReadOnly} onClick={() => { if (isQuestionEditorReadOnly) return; removeDraftFollowUp(editingFollowUpId!); setEditingFollowUpId(null); setShowFollowUpEditor(false); }}>Remove this follow-up</button>}
                </main>
            </div>
        );
    }

    if (showReferralEditor) {
        return (
            <div className="questionnaire-home-page">
                <Header1 />
                <main className="questionnaire-home-content questionnaire-create-content question-editor-content">
                    <button type="button" className="questionnaire-inline-back" onClick={() => setShowReferralEditor(false)}>‹ Clinical level</button>
                    {renderSteps(4)}
                    <h2>Referred for</h2>
                    <div className="screening-field">
                        <label htmlFor="referred-for-question">Question</label>
                        <input id="referred-for-question" value="Referred for" readOnly />
                    </div>
                    <div className="screening-field">
                        <label>Answer type</label>
                        <div className="question-answer-types">
                            {(['Choose one', 'Choose many'] as const).map((type) => (
                                <button type="button" key={type} disabled={isScreeningReadOnly} className={referralAnswerType === type ? 'selected' : ''} onClick={() => { if (!isScreeningReadOnly) setReferralAnswerType(type); }}>{type}</button>
                            ))}
                        </div>
                    </div>
                    <div className="screening-field question-options-field">
                        <label>Answers</label>
                        <div className="question-option-list">
                            {referralAnswers.map((answer, index) => (
                                <div className="question-option-row" key={index}>
                                    <input aria-label={`Referral answer ${index + 1}`} value={answer} disabled={isScreeningReadOnly} onChange={(event) => { if (!isScreeningReadOnly) setReferralAnswers((answers) => answers.map((value, answerIndex) => answerIndex === index ? event.target.value : value)); }} />
                                    <button type="button" aria-label={`Remove referral answer ${index + 1}`} disabled={isScreeningReadOnly} onClick={() => { if (!isScreeningReadOnly) setReferralAnswers((answers) => answers.filter((_, answerIndex) => answerIndex !== index)); }}>×</button>
                                </div>
                            ))}
                        </div>
                        <button type="button" className="add-answer-option" disabled={isScreeningReadOnly} onClick={() => { if (!isScreeningReadOnly) setReferralAnswers((answers) => [...answers, '']); }}>+ Add answer</button>
                    </div>
                    <div className="questionnaire-create-actions">
                        <button type="button" className="questionnaire-back-button" onClick={() => setShowReferralEditor(false)}>Back</button>
                        <button type="button" className="questionnaire-create-button" disabled={!isScreeningReadOnly && !referralAnswers.some(Boolean)} onClick={() => { if (!isScreeningReadOnly) setReferralError(''); setShowReferralEditor(false); }}>Done</button>
                    </div>
                </main>
                <footer className="footer-container-fixed"><div className="footer-content"><p className="footer-text">Powered by</p><img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" /></div></footer>
            </div>
        );
    }

    if (showSaveSuccess) {
        return (
            <div className="questionnaire-home-page"><Header1 />
                <main className="questionnaire-home-content questionnaire-save-success">
                    <section className="questionnaire-success-card">
                        <h2>{isRegistrationFlow ? 'Registration Questions saved' : `${questionnaireTitle} screening saved`}</h2>
                        <p>{isRegistrationFlow ? 'Asked to every patient at registration.' : 'Add it to a clinic so staff can use it.'}</p>
                    </section>
                    {!isRegistrationFlow && (
                        <button type="button" className="questionnaire-create-button" onClick={() => navigate('/create-outreach-clinic')}>Add to a clinic</button>
                    )}
                    <button type="button" className="questionnaire-back-button" onClick={() => { returnToQuestionnaireList(); setQuestionnaireReloadKey((key) => key + 1); }}>Back to questionnaires</button>
                </main>
                <footer className="footer-container-fixed"><div className="footer-content"><p className="footer-text">Powered by</p><img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" /></div></footer>
            </div>
        );
    }

    if (showExistingDetails && selectedSpecialty) {
        return (
            <div className="questionnaire-home-page"><Header1 />
                <main className="questionnaire-home-content questionnaire-create-content existing-details-content">
                    {renderSteps(1)}
                    <h2>{isAllReadOnly ? `View ${questionnaireTitle} Screening` : `Edit ${questionnaireTitle} Screening`}</h2>
                    <p className="questionnaire-subtitle">{isAllReadOnly ? 'This questionnaire is read-only. Tap Next to view the questions.' : 'These details are fixed. Tap Next to change the questions.'}</p>
                    <section className="existing-details-card">
                        <p><span>Specialty</span><strong>{selectedSpecialty.name}</strong></p>
                        <p><span>Screening name</span><strong>{questionnaireTitle} Screening</strong></p>
                        <p><span>Who is this screening for?</span><strong>{screeningFor}</strong></p>
                        <p><span>Age</span><strong>{ageFrom || ageTo ? `${ageFrom || 'All'} - ${ageTo || 'ages'}` : 'All ages'}</strong></p>
                    </section>
                    <button type="button" className="retire-screening-button" onClick={() => {
                        if (existingSubDiseaseTypeId !== null) {
                            setRetirementError('');
                            setRetireDialog({ type: 'screening', id: existingSubDiseaseTypeId, name: questionnaireTitle });
                        }
                    }}>Retire this screening</button>
                    <div className="questionnaire-create-actions"><button type="button" className="questionnaire-back-button" onClick={returnToQuestionnaireList}>Cancel</button><button type="button" className="questionnaire-create-button" onClick={() => { setShowExistingDetails(false); setShowScreeningSetup(true); }}>Next</button></div>
                </main>
                <footer className="footer-container-fixed"><div className="footer-content"><p className="footer-text">Powered by</p><img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" /></div></footer>
                {renderRetireDialog()}
            </div>
        );
    }

    if (showReview && selectedSpecialty) {
        return (
            <div className="questionnaire-home-page">
                <Header1 />
                <main className="questionnaire-home-content questionnaire-create-content review-content">
                    {renderSteps(6)}
                    <h2>Review</h2>
                    <p className="questionnaire-subtitle">This is what staff will see.</p>
                    <section className="review-card">
                        <h3>{questionnaireTitle} Screening <span>{selectedSpecialty.name}</span></h3>
                        <p>For {screeningFor || 'Everyone'}{ageFrom || ageTo ? ` · Ages ${ageFrom || 'all'} to ${ageTo || 'all'}` : ''}</p>
                        <div className="review-question">
                            <label>{questionnaireTitle} Examination <b>*</b></label>
                            <select defaultValue=""><option value="" disabled>Yes / No / Not now</option><option>Yes</option><option>No</option><option>Not now</option></select>
                            <small>If No / Not now: Not willing, Not eligible, Others</small>
                        </div>
                        {addedQuestions.map((question) => (
                            <div className="review-question" key={question.id}>
                                <label>{question.text}{question.required && <b> *</b>}</label>
                                {question.answerType === 'Choose one' ? (
                                    <select defaultValue=""><option value="" disabled>Select an option</option>{question.answers.map((answer) => <option key={answer}>{answer}</option>)}</select>
                                ) : question.answerType === 'Choose many' ? (
                                    <div className="review-checkboxes">{question.answers.map((answer) => <label key={answer}><input type="checkbox" /> {answer}</label>)}</div>
                                ) : (
                                    <input readOnly placeholder={question.answerType} />
                                )}
                                {question.answers.length > 0 && question.answerType !== 'Choose one' && question.answerType !== 'Choose many' && <small>{question.answers.join(' / ')}</small>}
                                {question.followUps.length > 0 && <div className="review-follow-up-children">{renderReviewFollowUps(question.followUps)}</div>}
                            </div>
                        ))}
                        {clinicalLevel === 'Yes' && <div className="review-question"><label>Referral <b>*</b></label><select defaultValue=""><option value="" disabled>Yes / No</option><option>Yes</option><option>No</option></select></div>}
                        {clinicalLevel === 'Yes' && (
                            <div className="review-question">
                                <label>Referred for <b>*</b></label>
                                {referralAnswerType === 'Choose many' ? (
                                    <div className="review-checkboxes">
                                        {referralAnswers.filter(Boolean).map((answer) => <label key={answer}><input type="checkbox" /> {answer}</label>)}
                                    </div>
                                ) : (
                                    <select defaultValue="">
                                        <option value="" disabled>Select an option</option>
                                        {referralAnswers.filter(Boolean).map((answer) => <option key={answer}>{answer}</option>)}
                                    </select>
                                )}
                            </div>
                        )}
                    </section>
                    {clinicalLevel === 'Yes' && (
                        <section className="review-card clinical-review-card">
                            <h3>{questionnaireTitle} Clinical Evaluation</h3>
                            <div className="review-question">
                                <label>{questionnaireTitle} Clinical Evaluation <b>*</b></label>
                                <select defaultValue=""><option value="" disabled>Yes / No</option><option>Yes</option><option>No</option></select>
                            </div>
                        {clinicalLevel === 'Yes' && clinicalQuestions.map((question) => (
                            <div className="review-question" key={`clinical-${question.id}`}>
                                <label>Clinical: {question.text}{question.required && <b> *</b>}</label>
                                {question.answerType === 'Choose one' ? (
                                    <select defaultValue=""><option value="" disabled>Select an option</option>{question.answers.map((answer) => <option key={answer}>{answer}</option>)}</select>
                                ) : question.answerType === 'Choose many' ? (
                                    <div className="review-checkboxes">{question.answers.map((answer) => <label key={answer}><input type="checkbox" /> {answer}</label>)}</div>
                                ) : <input readOnly placeholder={question.answerType} />}
                                {question.followUps.length > 0 && <div className="review-follow-up-children">{renderReviewFollowUps(question.followUps)}</div>}
                            </div>
                        ))}
                        </section>
                    )}
                    <p className="review-clinical-note">{clinicalLevel === 'No' ? 'No clinical level.' : 'Clinical questions are included for Clinical Evaluation.'}</p>
                    {saveMessage && <p className={`questionnaire-save-message ${saveMessage.includes('successfully') ? 'success' : 'error'}`}>{saveMessage}</p>}
                    <div className="questionnaire-create-actions">
                        <button type="button" className="questionnaire-back-button" onClick={() => setShowReview(false)}>Back</button>
                        <button type="button" className="questionnaire-create-button" disabled={isSavingQuestionnaire || isAllReadOnly} onClick={handleSaveQuestionnaire}>
                            {isSavingQuestionnaire ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                </main>
                <footer className="footer-container-fixed"><div className="footer-content"><p className="footer-text">Powered by</p><img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" /></div></footer>
            </div>
        );
    }

    if (showClinicalLevel) {
        return (
            <div className="questionnaire-home-page">
                <Header1 />
                <main className="questionnaire-home-content questionnaire-create-content clinical-level-content">
                    <button type="button" className="questionnaire-inline-back" onClick={() => setShowClinicalLevel(false)}>‹ Questions</button>
                    {renderSteps(4)}
                    <h2>Is a clinical level needed?</h2>
                    <p className="clinical-level-description">Clinical level means a doctor checks referred patients in Clinical Evaluation.</p>
                    <div className="clinical-level-options">
                        <button type="button" disabled={isScreeningReadOnly} className={clinicalLevel === 'Yes' ? 'selected' : ''} onClick={() => { if (!isScreeningReadOnly) { setClinicalLevelError(''); setClinicalLevel('Yes'); } }}>Yes</button>
                        <button type="button" disabled={isScreeningReadOnly} className={clinicalLevel === 'No' ? 'selected' : ''} onClick={() => { if (!isScreeningReadOnly) { setReferralError(''); setClinicalLevelError(''); setClinicalLevel('No'); } }}>No</button>
                    </div>
                    <p className="clinical-level-description">{clinicalLevel === 'Yes' ? 'Staff will mark Referral Yes or No at the end of screening. Referral Yes patients go to Clinical Evaluation.' : 'Screening ends after the questions. No referral step.'}</p>
                    {clinicalLevel === 'Yes' && (
                        <button type="button" className="primary-question-card fixed-referral-question" onClick={() => setShowReferralEditor(true)}>
                            <span className="primary-question-star">★</span>
                            <div><strong>Referred for</strong><p>{referralAnswers.some(Boolean) ? referralAnswers.filter(Boolean).join(', ') : `Choose the referral reason · ${referralAnswerType}`}</p></div>
                            <span aria-hidden="true">›</span>
                        </button>
                    )}
                    {referralError && <p className="clinical-questions-error">{referralError}</p>}
                    {clinicalLevelError && <p className="clinical-level-error">{clinicalLevelError}</p>}
                    <div className="questionnaire-create-actions">
                        <button type="button" className="questionnaire-back-button" onClick={() => setShowClinicalLevel(false)}>Back</button>
                        <button
                            type="button"
                            className="questionnaire-create-button"
                            disabled={isCheckingClinicalPending}
                            onClick={() => {
                                if (clinicalLevel === 'Yes') {
                                    if (!referralAnswers.some((answer) => answer.trim())) {
                                        setReferralError('Please add at least one answer for Referred for before proceeding.');
                                        return;
                                    }
                                    setReferralError('');
                                }
                                handleClinicalLevelNext();
                            }}
                        >
                            {isCheckingClinicalPending ? 'Checking...' : 'Next'}
                        </button>
                    </div>
                </main>
                <footer className="footer-container-fixed"><div className="footer-content"><p className="footer-text">Powered by</p><img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" /></div></footer>
            </div>
        );
    }

    if (showClinicalQuestions && !showQuestionEditor) {
        return (
            <div className="questionnaire-home-page">
                <Header1 />
                <main className="questionnaire-home-content questionnaire-create-content questions-list-content">
                    <button type="button" className="questionnaire-inline-back" onClick={() => { setShowClinicalQuestions(false); setShowClinicalLevel(true); }}>‹ Clinical level</button>
                    {renderSteps(5)}
                    <h2>{questionnaireTitle}: clinical questions</h2>
                    <p className="questionnaire-subtitle">What the doctor fills in Clinical Evaluation.</p>
                    <div className="primary-question-card">
                        <span className="primary-question-star">★</span>
                        <div>
                            <strong>{questionnaireTitle} Clinical Evaluation</strong>
                            <p>First question, asked to every referred patient · Yes / No</p>
                        </div>
                        <span aria-hidden="true">›</span>
                    </div>
                    <h3 className="then-ask-label">Then ask</h3>
                    {clinicalQuestions.map((question, index) => (
                        <button type="button" className="added-question-card" key={question.id} onClick={() => {
                            setQuestionEditorScope('clinical'); setEditingQuestionId(question.id); setQuestionText(question.text); setAnswerType(question.answerType); setAnswerOptions(question.answers.length ? question.answers : ['']); setDraftFollowUps(question.followUps); setMustBeAnswered(question.required); setShowQuestionEditor(true);
                        }}>
                            <span>{index + 1}</span><div><strong>{question.text}</strong><p>{question.answerType}</p></div><span aria-hidden="true">›</span>
                        </button>
                    ))}
                    <button type="button" className="add-question-button" disabled={isClinicalReadOnly} onClick={() => { if (isClinicalReadOnly) return; setClinicalQuestionsError(''); setQuestionEditorScope('clinical'); setEditingQuestionId(null); setQuestionText(''); setAnswerType('Yes / No'); setAnswerOptions(['']); setDraftFollowUps([]); setMustBeAnswered(true); setShowQuestionEditor(true); }}>+ Add question</button>
                    {clinicalQuestionsError && <p className="clinical-questions-error">{clinicalQuestionsError}</p>}
                    <div className="questionnaire-create-actions"><button type="button" className="questionnaire-back-button" onClick={() => { setShowClinicalQuestions(false); setShowClinicalLevel(true); }}>Back</button><button type="button" className="questionnaire-create-button" onClick={() => { if (clinicalQuestions.length === 0) { setClinicalQuestionsError('Clinical is enabled. Please add at least one clinical question before proceeding.'); return; } setShowReview(true); }}>Next</button></div>
                </main>
                <footer className="footer-container-fixed"><div className="footer-content"><p className="footer-text">Powered by</p><img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" /></div></footer>
            </div>
        );
    }

    if (showQuestionEditor) {
        const answerTypes = ['Yes / No', 'Choose one', 'Choose many', 'Number', 'Text', 'Date'];
        const needsAnswerOptions = answerType === 'Choose one' || answerType === 'Choose many';
        const followUpValues = answerType === 'Yes / No' ? ['Yes', 'No'] : answerOptions;
        const supportsFollowUps = ['Yes / No', 'Choose one', 'Choose many'].includes(answerType);
        const activeQuestions = questionEditorScope === 'clinical' ? clinicalQuestions : addedQuestions;
        const updateActiveQuestions = (update: (questions: AddedQuestion[]) => AddedQuestion[]) => {
            if (questionEditorScope === 'clinical') {
                setClinicalQuestions(update);
            } else {
                setAddedQuestions(update);
            }
        };
        const editorQuestionNumber = editingQuestionId === null
            ? activeQuestions.length + 1
            : activeQuestions.findIndex((question) => question.id === editingQuestionId) + 1;
        const closeEditor = () => {
            setShowQuestionEditor(false);
            setEditingQuestionId(null);
        };
        return (
            <div className="questionnaire-home-page">
                <Header1 />
                <main className="questionnaire-home-content questionnaire-create-content question-editor-content">
                    <button type="button" className="questionnaire-inline-back" onClick={closeEditor}>‹ Questions</button>
                    <h2>Question {editorQuestionNumber}</h2>
                    <div className="screening-field">
                        <label htmlFor="question-text">Question</label>
                        <input
                            id="question-text"
                            value={questionText}
                            disabled={isQuestionEditorReadOnly}
                            onChange={(event) => { if (!isQuestionEditorReadOnly) setQuestionText(event.target.value); }}
                            placeholder="Type the question"
                        />
                    </div>
                    <div className="screening-field">
                        <label>Answer type</label>
                        <div className="question-answer-types">
                            {answerTypes.map((type) => (
                                <button
                                    type="button"
                                    key={type}
                                    disabled={isQuestionEditorReadOnly}
                                    className={answerType === type ? 'selected' : ''}
                                    onClick={() => {
                                        if (isQuestionEditorReadOnly) return;
                                        const wasChoiceAnswer = answerType === 'Choose one' || answerType === 'Choose many';
                                        setAnswerType(type);
                                        if ((type === 'Choose one' || type === 'Choose many') && (!wasChoiceAnswer || answerOptions.length === 0)) {
                                            setAnswerOptions(['', '']);
                                        }
                                    }}
                                >
                                    {type}
                                </button>
                            ))}
                        </div>
                    </div>
                    {(needsAnswerOptions || answerType === 'Yes / No') && (
                        <div className="screening-field question-options-field">
                            <label>Answers, and what to ask next</label>
                            <div className="question-option-list">
                                {followUpValues.map((option, index) => (
                                    <React.Fragment key={`${option}-${index}`}>
                                        <div className="question-option-row">
                                            {answerType === 'Yes / No' ? <strong>{option}</strong> : <input aria-label={`Answer option ${index + 1}`} value={option} disabled={isQuestionEditorReadOnly} onChange={(event) => { if (!isQuestionEditorReadOnly) setAnswerOptions((options) => options.map((value, optionIndex) => optionIndex === index ? event.target.value : value)); }} />}
                                            {supportsFollowUps && <button type="button" className="follow-up-link" disabled={isQuestionEditorReadOnly} onClick={() => { if (isQuestionEditorReadOnly) return; setEditingFollowUpId(null); setFollowUpTrigger(option); setFollowUpParentId(null); setFollowUpDepth(1); setFollowUpText(''); setFollowUpAnswerType('Yes / No'); setFollowUpAnswers(['']); setFollowUpRequired(true); setShowFollowUpEditor(true); }}>+ Follow-up</button>}
                                            {answerType !== 'Yes / No' && <button type="button" aria-label={`Remove answer option ${index + 1}`} disabled={isQuestionEditorReadOnly} onClick={() => { if (!isQuestionEditorReadOnly) setAnswerOptions((options) => options.filter((_, optionIndex) => optionIndex !== index)); }}>×</button>}
                                        </div>
                                        {draftFollowUps.filter((followUp) => followUp.triggerValue === option).map((followUp) => (
                                            <div className="saved-follow-up" key={followUp.id}>
                                                <span className="saved-follow-up-arrow">→</span>
                                                <div className="saved-follow-up-copy"><strong>{followUp.text}</strong><small>{followUp.answerType} · {followUp.required ? 'required' : 'optional'}</small></div>
                                                <button type="button" className="saved-follow-up-edit" onClick={() => { setEditingFollowUpId(followUp.id); setFollowUpTrigger(followUp.triggerValue); setFollowUpParentId(null); setFollowUpDepth(1); setFollowUpText(followUp.text); setFollowUpAnswerType(followUp.answerType); setFollowUpAnswers(followUp.answers.length ? followUp.answers : ['']); setFollowUpRequired(followUp.required); setShowFollowUpEditor(true); }}>{isQuestionEditorReadOnly ? 'View' : 'Edit'}</button>
                                            </div>
                                        ))}
                                    </React.Fragment>
                                ))}
                            </div>
                            {answerType !== 'Yes / No' && <button type="button" className="add-answer-option" disabled={isQuestionEditorReadOnly} onClick={() => { if (!isQuestionEditorReadOnly) setAnswerOptions((options) => [...options, '']); }}>+ Add answer</button>}
                        </div>
                    )}
                    <label className="required-question-toggle">
                        <input type="checkbox" checked={mustBeAnswered} disabled={isQuestionEditorReadOnly} onChange={(event) => { if (!isQuestionEditorReadOnly) setMustBeAnswered(event.target.checked); }} />
                        <span>Must be answered</span>
                    </label>
                    <div className="questionnaire-create-actions">
                        <button
                            type="button"
                            className="questionnaire-back-button"
                            disabled={isQuestionEditorReadOnly}
                            onClick={() => {
                                if (isQuestionEditorReadOnly) return;
                                if (editingQuestionId !== null) {
                                    updateActiveQuestions((questions) => questions.filter((question) => question.id !== editingQuestionId));
                                }
                                closeEditor();
                            }}
                        >
                            Remove question
                        </button>
                        <button
                            type="button"
                            className="questionnaire-create-button"
                            disabled={!isQuestionEditorReadOnly && !questionText.trim()}
                            onClick={() => {
                                if (isQuestionEditorReadOnly) {
                                    closeEditor();
                                    return;
                                }
                                const question = {
                                    id: editingQuestionId ?? Date.now(),
                                    text: questionText.trim(),
                                    answerType,
                                    answers: needsAnswerOptions ? answerOptions.filter(Boolean) : [],
                                    required: mustBeAnswered,
                                    followUps: draftFollowUps,
                                };
                                updateActiveQuestions((questions) => editingQuestionId === null
                                    ? [...questions, question]
                                    : questions.map((item) => item.id === editingQuestionId ? question : item));
                                if (questionEditorScope === 'clinical') {
                                    setClinicalQuestionsError('');
                                } else {
                                    setScreeningQuestionsError('');
                                }
                                setQuestionText('');
                                setAnswerType('Yes / No');
                                setMustBeAnswered(true);
                                setAnswerOptions(['']);
                                closeEditor();
                            }}
                        >
                            Done
                        </button>
                    </div>
                </main>
                <footer className="footer-container-fixed"><div className="footer-content"><p className="footer-text">Powered by</p><img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" /></div></footer>
            </div>
        );
    }

    if (showQuestionsSetup) {
        const isAtRegistrationLimit = isRegistrationFlow && addedQuestions.length >= 5;
        return (
            <div className="questionnaire-home-page">
                <Header1 />
                <main className="questionnaire-home-content questionnaire-create-content questions-list-content">
                    <button
                        type="button"
                        className="questionnaire-inline-back"
                        onClick={() => isRegistrationFlow ? returnToQuestionnaireList() : setShowQuestionsSetup(false)}
                    >
                        {isRegistrationFlow ? '‹ Set up Questionnaire' : '‹ Screening'}
                    </button>
                    {!isRegistrationFlow && renderSteps(3)}
                    <h2>{isRegistrationFlow ? 'Registration Questions' : `${questionnaireTitle}: questions`}</h2>
                    {isRegistrationFlow ? (
                        <p className="questionnaire-subtitle">Asked to every patient at registration, whatever the screening. Up to 5, to keep registration quick.</p>
                    ) : (
                        <>
                            <div className="primary-question-card">
                                <span className="primary-question-star">★</span>
                                <div><strong>{questionnaireTitle} Examination</strong><p>First question, asked to everyone · Yes / No / Not now</p></div>
                                <span aria-hidden="true">›</span>
                            </div>
                            <h3 className="then-ask-label">Then ask</h3>
                        </>
                    )}
                    {addedQuestions.map((question, index) => (
                        <button
                            type="button"
                            className="added-question-card"
                            key={question.id}
                            onClick={() => {
                                setQuestionEditorScope('screening');
                                setEditingQuestionId(question.id);
                                setQuestionText(question.text);
                                setAnswerType(question.answerType);
                                setAnswerOptions(question.answers.length ? question.answers : ['']);
                                setDraftFollowUps(question.followUps);
                                setMustBeAnswered(question.required);
                                setShowQuestionEditor(true);
                            }}
                        >
                            <span>{index + 1}</span>
                            <div><strong>{question.text}</strong><p>{question.answerType}</p></div>
                            <span aria-hidden="true">›</span>
                        </button>
                    ))}
                    <button
                        type="button"
                        className="add-question-button"
                        disabled={isScreeningReadOnly || isAtRegistrationLimit}
                        onClick={() => {
                            if (isScreeningReadOnly || isAtRegistrationLimit) return;
                            setScreeningQuestionsError('');
                            setQuestionEditorScope('screening');
                            setEditingQuestionId(null);
                            setQuestionText('');
                            setAnswerType('Yes / No');
                            setAnswerOptions(['']);
                            setDraftFollowUps([]);
                            setMustBeAnswered(true);
                            setShowQuestionEditor(true);
                        }}
                    >
                        + Add question
                    </button>
                    {screeningQuestionsError && <p className="clinical-questions-error">{screeningQuestionsError}</p>}
                    {isRegistrationFlow && saveMessage && (
                        <p className={`questionnaire-save-message ${saveMessage.includes('successfully') ? 'success' : 'error'}`}>{saveMessage}</p>
                    )}
                    <div className="questionnaire-create-actions">
                        <button
                            type="button"
                            className="questionnaire-back-button"
                            onClick={() => isRegistrationFlow ? returnToQuestionnaireList() : setShowQuestionsSetup(false)}
                        >
                            Back
                        </button>
                        {isRegistrationFlow ? (
                            <button
                                type="button"
                                className="questionnaire-create-button"
                                disabled={isSavingQuestionnaire || isAllReadOnly || addedQuestions.length === 0}
                                onClick={handleSaveQuestionnaire}
                            >
                                {isSavingQuestionnaire ? 'Saving...' : 'Save'}
                            </button>
                        ) : (
                            <button type="button" className="questionnaire-create-button" onClick={() => {
                                if (addedQuestions.length === 0) {
                                    setScreeningQuestionsError('Please add at least one screening question before proceeding.');
                                    return;
                                }
                                setShowClinicalLevel(true);
                            }}>Next</button>
                        )}
                    </div>
                </main>
                <footer className="footer-container-fixed"><div className="footer-content"><p className="footer-text">Powered by</p><img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" /></div></footer>
            </div>
        );
    }

    if (showScreeningSetup && selectedSpecialty) {
        return (
            <div className="questionnaire-home-page">
                <Header1 />
                <main className="questionnaire-home-content questionnaire-create-content">
                    <button type="button" className="questionnaire-inline-back" onClick={() => setShowScreeningSetup(false)}>
                        ‹ Specialty
                    </button>
                    {renderSteps(2)}

                    <h2>{selectedSpecialtyLabel}: new screening</h2>
                    {/* specialtyId is preserved for the questionnaire-create POST request. */}
                    <input type="hidden" name="specialtyId" value={specialtyId ?? ''} />

                    <div className="screening-field">
                        <label htmlFor="screening-name">Screening name <span>*</span></label>
                        <input
                            id="screening-name"
                            value={screeningName}
                            disabled={isScreeningReadOnly}
                            onChange={(event) => { if (!isScreeningReadOnly) setScreeningName(event.target.value); }}
                            placeholder="e.g. Glaucoma"
                        />
                    </div>

                    <div className="screening-field">
                        <label>Who is this screening for? <span>*</span></label>
                        <div className="screening-for-options">
                            {['Everyone', 'Women only', 'Men only'].map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    disabled={isScreeningReadOnly}
                                    className={screeningFor === option ? 'selected' : ''}
                                    onClick={() => { if (!isScreeningReadOnly) setScreeningFor(option); }}
                                >
                                    {option}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="screening-field">
                        <label>Age <small>(optional)</small></label>
                        <div className="screening-age-range">
                            <input aria-label="Age from" inputMode="numeric" value={ageFrom} disabled={isScreeningReadOnly} onChange={(event) => { if (!isScreeningReadOnly) setAgeFrom(event.target.value.replace(/[^0-9]/g, '')); }} placeholder="From" />
                            <span>to</span>
                            <input aria-label="Age to" inputMode="numeric" value={ageTo} disabled={isScreeningReadOnly} onChange={(event) => { if (!isScreeningReadOnly) setAgeTo(event.target.value.replace(/[^0-9]/g, '')); }} placeholder="To" />
                        </div>
                        <small>Leave empty for all ages.</small>
                        {ageFrom && ageTo && parseInt(ageFrom, 10) >= parseInt(ageTo, 10) && (
                            <small style={{ color: 'red' }}>To age must be greater than From age.</small>
                        )}
                    </div>

                    <div className="questionnaire-create-actions">
                        <button type="button" className="questionnaire-back-button" onClick={() => setShowScreeningSetup(false)}>Back</button>
                        <button
                            type="button"
                            className="questionnaire-create-button"
                            disabled={Boolean(!screeningName.trim() || !screeningFor || (ageFrom !== '' && ageTo !== '' && parseInt(ageFrom, 10) >= parseInt(ageTo, 10)))}
                            onClick={() => setShowQuestionsSetup(true)}
                        >
                            Next
                        </button>
                    </div>
                </main>
                <footer className="footer-container-fixed">
                    <div className="footer-content">
                        <p className="footer-text">Powered by</p>
                        <img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" />
                    </div>
                </footer>
            </div>
        );
    }

    if (showCreateQuestionnaire) {
        return (
            <div className="questionnaire-home-page">
                <Header1 />

                <main className="questionnaire-home-content questionnaire-create-content">
                    <button
                        type="button"
                        className="questionnaire-inline-back"
                        onClick={returnToQuestionnaireList}
                    >
                        ‹ Set up Questionnaire
                    </button>
                    {renderSteps(1)}
                    <h2>Which specialty?</h2>
                    <div className="specialty-choice-list">
                        {specialties.map((specialty) => (
                            <button
                                key={`${specialty.specialtyId ?? 'other'}-${specialty.name}`}
                                type="button"
                                className={`specialty-choice ${selectedSpecialty?.specialtyId === specialty.specialtyId && selectedSpecialty?.name === specialty.name ? 'selected' : ''}`}
                                onClick={() => {
                                    setSelectedSpecialty(specialty);
                                    setSpecialtyId(specialty.specialtyId);
                                    if (specialty.name !== 'Other specialty') setOtherSpecialtyName('');
                                }}
                            >
                                {specialty.name}
                            </button>
                        ))}
                    </div>
                    {isOtherSpecialty && (
                        <div className="screening-field">
                            <label htmlFor="other-specialty-name">Specialty name</label>
                            <input
                                id="other-specialty-name"
                                value={otherSpecialtyName}
                                onChange={(event) => setOtherSpecialtyName(event.target.value)}
                                placeholder="e.g. ENT"
                            />
                        </div>
                    )}
                    <div className="questionnaire-create-actions">
                        <button type="button" className="questionnaire-back-button" onClick={returnToQuestionnaireList}>Cancel</button>
                        <button
                            type="button"
                            className="questionnaire-create-button"
                            disabled={!selectedSpecialty || (isOtherSpecialty && !otherSpecialtyName.trim())}
                            onClick={() => setShowScreeningSetup(true)}
                        >
                            Next
                        </button>
                    </div>
                </main>

                <footer className="footer-container-fixed">
                    <div className="footer-content">
                        <p className="footer-text">Powered by</p>
                        <img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" />
                    </div>
                </footer>
            </div>
        );
    }

    const registrationDiseaseType = diseaseTypes.find((dt) => isRegistrationDiseaseType(dt.diseaseType));
    const registrationSubDiseaseType = registrationDiseaseType?.subDiseaseTypes?.find(
        (sdt) => !sdt.isRecordDeleted
    ) || registrationDiseaseType?.subDiseaseTypes?.[0];
    const regularDiseaseTypes = diseaseTypes.filter((dt) => !isRegistrationDiseaseType(dt.diseaseType));

    const handleOpenRegistrationQuestions = () => {
        if (registrationSubDiseaseType && registrationDiseaseType) {
            openExistingQuestionnaire(registrationSubDiseaseType, registrationDiseaseType.diseaseType);
            return;
        }
        returnToQuestionnaireList();
        const specialtyName = registrationDiseaseType?.diseaseType || 'Registration Question';
        const specialtyIdValue = registrationDiseaseType?.id ?? null;
        setIsRegistrationFlow(true);
        setSelectedSpecialty({ specialtyId: specialtyIdValue, name: specialtyName });
        setSpecialtyId(specialtyIdValue);
        setScreeningName(specialtyName);
        setScreeningFor('Everyone');
        setClinicalLevel('No');
        setShowQuestionsSetup(true);
    };

    return (
        <div className="questionnaire-home-page">
            <Header1 />

            <main className="questionnaire-home-content">
                <button
                    type="button"
                    className="app-back-link"
                    onClick={() => navigate('/responsive-cancer-institute')}
                    style={{ marginBottom: '10px' }}
                >
                    <FontAwesomeIcon icon={faChevronLeft} />
                    <span>Home</span>
                </button>
                <h2>Set up Questionnaire</h2>
                <p className="questionnaire-subtitle">Questions your staff ask at registration and screening.</p>

                {isLoadingQuestionnaires && <p className="questionnaire-status">Loading questionnaires...</p>}
                {questionnaireError && <p className="questionnaire-error">{questionnaireError}</p>}

                {!isLoadingQuestionnaires && !questionnaireError && (
                    <button
                        type="button"
                        className="registration-questions-card"
                        disabled={isLoadingExisting}
                        onClick={handleOpenRegistrationQuestions}
                    >
                        <div className="registration-questions-copy">
                            <span className="registration-questions-title-row">
                                <strong>Registration Questions</strong>
                            </span>
                            <p>Asked to every patient at registration</p>
                        </div>
                        <span className="registration-questions-chevron" aria-hidden="true">›</span>
                    </button>
                )}

                {!isLoadingQuestionnaires && !questionnaireError && regularDiseaseTypes.map((diseaseType) => (
                    <section className={`questionnaire-specialty ${diseaseType.isRecordDeleted ? 'retired-specialty' : ''}`} key={diseaseType.diseaseType}>
                        <div className="questionnaire-specialty-heading">
                            <h3>{diseaseType.diseaseType}{diseaseType.isRecordDeleted && <span className="retired-badge">Retired</span>}</h3>
                            {diseaseType.isRecordDeleted ? (
                                <button type="button" className="restore-action" onClick={() => handleRetireOrRestore({ type: 'specialty', id: diseaseType.id ?? 0, name: diseaseType.diseaseType }, false)} disabled={isUpdatingRetirement || diseaseType.id === undefined}>Restore</button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setRetirementError('');
                                        setRetireDialog({
                                            type: 'specialty',
                                            id: diseaseType.id ?? 0,
                                            name: diseaseType.diseaseType,
                                            screeningCount: diseaseType.subDiseaseTypes.length,
                                        });
                                    }}
                                >
                                    Retire specialty
                                </button>
                            )}
                        </div>
                        {diseaseType.subDiseaseTypes.map((subDiseaseType) => {
                            const isRetired = Boolean(diseaseType.isRecordDeleted || subDiseaseType.isRecordDeleted);
                            return isRetired ? (
                                <div className="questionnaire-list-item retired-questionnaire" key={subDiseaseType.id}>
                                    <span>{questionnaireName(subDiseaseType.description)} <small className="retired-badge">Retired</small></span>
                                    <button type="button" className="restore-action" onClick={() => handleRetireOrRestore({ type: 'screening', id: subDiseaseType.id, name: questionnaireName(subDiseaseType.description) }, false)} disabled={isUpdatingRetirement}>Restore</button>
                                </div>
                            ) : (
                                <button type="button" className="questionnaire-list-item" key={subDiseaseType.id} disabled={isLoadingExisting} onClick={() => openExistingQuestionnaire(subDiseaseType, diseaseType.diseaseType)}>
                                    <span>{questionnaireName(subDiseaseType.description)}</span>
                                    <span aria-hidden="true">›</span>
                                </button>
                            );
                        })}
                    </section>
                ))}

                {!isLoadingQuestionnaires && !questionnaireError && regularDiseaseTypes.length === 0 && !registrationDiseaseType && (
                    <p className="questionnaire-status">No questionnaires are available for this hospital.</p>
                )}
                {isLoadingExisting && <p className="questionnaire-status">Loading questionnaire...</p>}

                <button
                    type="button"
                    className="questionnaire-create-button"
                    onClick={() => {
                        returnToQuestionnaireList();
                        setShowCreateQuestionnaire(true);
                    }}
                >
                    + Create new questionnaire
                </button>
                <button type="button" className="questionnaire-back-button" onClick={handleClose}>Back</button>
            </main>

            <footer className="footer-container-fixed">
                <div className="footer-content">
                    <p className="footer-text">Powered by</p>
                    <img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" />
                </div>
            </footer>
            {renderRetireDialog()}
        </div>
    );
};

export default QuestionnaireSetup;
