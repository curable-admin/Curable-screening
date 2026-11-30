import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './QuestionnaireSetup.css';
import Header1 from './Header1';
import axios from 'axios';
import config from '../config';

interface SubDiseaseType {
    id: number;
    description: string;
}

interface DiseaseType {
    diseaseType: string;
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
}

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
    // Keep this API value for the questionnaire create POST request in the final step.
    const [specialtyId, setSpecialtyId] = useState<number | null>(null);
    const [screeningName, setScreeningName] = useState('');
    const [screeningFor, setScreeningFor] = useState('');
    const [ageFrom, setAgeFrom] = useState('');
    const [ageTo, setAgeTo] = useState('');
    const [showQuestionsSetup, setShowQuestionsSetup] = useState(false);
    const [showQuestionEditor, setShowQuestionEditor] = useState(false);
    const [showClinicalLevel, setShowClinicalLevel] = useState(false);
    const [showReview, setShowReview] = useState(false);
    const [clinicalLevel] = useState<'No'>('No');
    const [addedQuestions, setAddedQuestions] = useState<AddedQuestion[]>([]);
    const [questionText, setQuestionText] = useState('');
    const [answerType, setAnswerType] = useState('Yes / No');
    const [mustBeAnswered, setMustBeAnswered] = useState(true);
    const [answerOptions, setAnswerOptions] = useState<string[]>(['']);
    const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null);
    const [diseaseTypes, setDiseaseTypes] = useState<DiseaseType[]>([]);
    const [isLoadingQuestionnaires, setIsLoadingQuestionnaires] = useState(false);
    const [questionnaireError, setQuestionnaireError] = useState('');

    useEffect(() => {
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
                    `${config.appURL}/curable/diseasetypes/hospital/${hospitalId}`,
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
    }, []);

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
                    .filter((item) => item.name);
                setSpecialties([...apiSpecialties, { specialtyId: null, name: 'Other specialty' }]);
            } catch (error) {
                console.error('Unable to load specialties:', error);
                setSpecialties([{ specialtyId: null, name: 'Other specialty' }]);
            }
        };
        fetchSpecialties();
    }, [showCreateQuestionnaire]);

    const questionnaireTitle = screeningName.trim() || 'New screening';

    if (showReview && selectedSpecialty) {
        return (
            <div className="questionnaire-home-page">
                <Header1 />
                <main className="questionnaire-home-content questionnaire-create-content review-content">
                    <div className="questionnaire-steps" aria-label="Questionnaire creation steps">
                        <span>1. Details</span><span>2. Questions</span><span>3. Clinical level</span><span className="active">4. Review</span>
                    </div>
                    <h2>Review</h2>
                    <p className="questionnaire-subtitle">This is what staff will see.</p>
                    <section className="review-card">
                        <h3>{questionnaireTitle} <span>{selectedSpecialty.name}</span></h3>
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
                            </div>
                        ))}
                    </section>
                    <p className="review-clinical-note">{clinicalLevel === 'No' ? 'No clinical level.' : 'Clinical level required.'}</p>
                    <div className="questionnaire-create-actions">
                        <button type="button" className="questionnaire-back-button" onClick={() => setShowReview(false)}>Back</button>
                        <button type="button" className="questionnaire-create-button">Save</button>
                    </div>
                </main>
                <footer className="footer-container-fixed"><div className="footer-content"><p className="footer-text">Powered By</p><img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" /></div></footer>
            </div>
        );
    }

    if (showClinicalLevel) {
        return (
            <div className="questionnaire-home-page">
                <Header1 />
                <main className="questionnaire-home-content questionnaire-create-content clinical-level-content">
                    <button type="button" className="questionnaire-inline-back" onClick={() => setShowClinicalLevel(false)}>‹ Questions</button>
                    <div className="questionnaire-steps" aria-label="Questionnaire creation steps">
                        <span>1. Details</span><span>2. Questions</span><span className="active">3. Clinical level</span><span>4. Review</span>
                    </div>
                    <h2>Is a clinical level needed?</h2>
                    <p className="clinical-level-description">Clinical level means a doctor checks referred patients in Clinical Evaluation.</p>
                    <div className="clinical-level-options">
                        <button type="button" disabled>Yes</button>
                        <button type="button" className="selected">No</button>
                    </div>
                    <p className="clinical-level-description">Screening ends after the questions. No referral step.</p>
                    <div className="questionnaire-create-actions">
                        <button type="button" className="questionnaire-back-button" onClick={() => setShowClinicalLevel(false)}>Back</button>
                        <button type="button" className="questionnaire-create-button" onClick={() => setShowReview(true)}>Next</button>
                    </div>
                </main>
                <footer className="footer-container-fixed"><div className="footer-content"><p className="footer-text">Powered By</p><img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" /></div></footer>
            </div>
        );
    }

    if (showQuestionEditor) {
        const answerTypes = ['Yes / No', 'Choose one', 'Choose many', 'Number', 'Text', 'Date'];
        const needsAnswerOptions = answerType === 'Choose one' || answerType === 'Choose many';
        const editorQuestionNumber = editingQuestionId === null
            ? addedQuestions.length + 1
            : addedQuestions.findIndex((question) => question.id === editingQuestionId) + 1;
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
                            onChange={(event) => setQuestionText(event.target.value)}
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
                                    className={answerType === type ? 'selected' : ''}
                                    onClick={() => {
                                        setAnswerType(type);
                                        if ((type === 'Choose one' || type === 'Choose many') && answerOptions.length === 0) {
                                            setAnswerOptions(['']);
                                        }
                                    }}
                                >
                                    {type}
                                </button>
                            ))}
                        </div>
                    </div>
                    {needsAnswerOptions && (
                        <div className="screening-field question-options-field">
                            <label>Answers</label>
                            <div className="question-option-list">
                                {answerOptions.map((option, index) => (
                                    <div className="question-option-row" key={index}>
                                        <input
                                            aria-label={`Answer option ${index + 1}`}
                                            value={option}
                                            onChange={(event) => setAnswerOptions((options) => options.map((value, optionIndex) => optionIndex === index ? event.target.value : value))}
                                        />
                                        <button
                                            type="button"
                                            aria-label={`Remove answer option ${index + 1}`}
                                            onClick={() => setAnswerOptions((options) => options.filter((_, optionIndex) => optionIndex !== index))}
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                            </div>
                            <button type="button" className="add-answer-option" onClick={() => setAnswerOptions((options) => [...options, ''])}>+ Add answer</button>
                        </div>
                    )}
                    <label className="required-question-toggle">
                        <input type="checkbox" checked={mustBeAnswered} onChange={(event) => setMustBeAnswered(event.target.checked)} />
                        <span>Must be answered</span>
                    </label>
                    <div className="questionnaire-create-actions">
                        <button
                            type="button"
                            className="questionnaire-back-button"
                            onClick={() => {
                                if (editingQuestionId !== null) {
                                    setAddedQuestions((questions) => questions.filter((question) => question.id !== editingQuestionId));
                                }
                                closeEditor();
                            }}
                        >
                            Remove question
                        </button>
                        <button
                            type="button"
                            className="questionnaire-create-button"
                            disabled={!questionText.trim()}
                            onClick={() => {
                                const question = {
                                    id: editingQuestionId ?? Date.now(),
                                    text: questionText.trim(),
                                    answerType,
                                    answers: needsAnswerOptions ? answerOptions.filter(Boolean) : [],
                                    required: mustBeAnswered,
                                };
                                setAddedQuestions((questions) => editingQuestionId === null
                                    ? [...questions, question]
                                    : questions.map((item) => item.id === editingQuestionId ? question : item));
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
                <footer className="footer-container-fixed"><div className="footer-content"><p className="footer-text">Powered By</p><img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" /></div></footer>
            </div>
        );
    }

    if (showQuestionsSetup) {
        return (
            <div className="questionnaire-home-page">
                <Header1 />
                <main className="questionnaire-home-content questionnaire-create-content questions-list-content">
                    <button type="button" className="questionnaire-inline-back" onClick={() => setShowQuestionsSetup(false)}>‹ Screening</button>
                    <div className="questionnaire-steps" aria-label="Questionnaire creation steps">
                        <span>1. Specialty</span><span>2. Screening</span><span className="active">3. Questions</span><span>4. Clinical level</span><span>5. Review</span>
                    </div>
                    <h2>{questionnaireTitle}: questions</h2>
                    <div className="primary-question-card">
                        <span className="primary-question-star">★</span>
                        <div><strong>{questionnaireTitle} Examination</strong><p>First question, asked to everyone · Yes / No / Not now</p></div>
                        <span aria-hidden="true">›</span>
                    </div>
                    <h3 className="then-ask-label">Then ask</h3>
                    {addedQuestions.map((question, index) => (
                        <button
                            type="button"
                            className="added-question-card"
                            key={question.id}
                            onClick={() => {
                                setEditingQuestionId(question.id);
                                setQuestionText(question.text);
                                setAnswerType(question.answerType);
                                setAnswerOptions(question.answers.length ? question.answers : ['']);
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
                        onClick={() => {
                            setEditingQuestionId(null);
                            setQuestionText('');
                            setAnswerType('Yes / No');
                            setAnswerOptions(['']);
                            setMustBeAnswered(true);
                            setShowQuestionEditor(true);
                        }}
                    >
                        + Add question
                    </button>
                    <div className="questionnaire-create-actions">
                        <button type="button" className="questionnaire-back-button" onClick={() => setShowQuestionsSetup(false)}>Back</button>
                        <button type="button" className="questionnaire-create-button" onClick={() => setShowClinicalLevel(true)}>Next</button>
                    </div>
                </main>
                <footer className="footer-container-fixed"><div className="footer-content"><p className="footer-text">Powered By</p><img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" /></div></footer>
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
                    <div className="questionnaire-steps" aria-label="Questionnaire creation steps">
                        <span>1. Specialty</span>
                        <span className="active">2. Screening</span>
                        <span>3. Questions</span>
                        <span>4. Clinical level</span>
                        <span>5. Review</span>
                    </div>

                    <h2>{selectedSpecialty.name}: new screening</h2>
                    {/* specialtyId is preserved for the questionnaire-create POST request. */}
                    <input type="hidden" name="specialtyId" value={specialtyId ?? ''} />

                    <div className="screening-field">
                        <label htmlFor="screening-name">Screening name <span>*</span></label>
                        <input
                            id="screening-name"
                            value={screeningName}
                            onChange={(event) => setScreeningName(event.target.value)}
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
                                    className={screeningFor === option ? 'selected' : ''}
                                    onClick={() => setScreeningFor(option)}
                                >
                                    {option}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="screening-field">
                        <label>Age <small>(optional)</small></label>
                        <div className="screening-age-range">
                            <input aria-label="Age from" inputMode="numeric" value={ageFrom} onChange={(event) => setAgeFrom(event.target.value)} placeholder="From" />
                            <span>to</span>
                            <input aria-label="Age to" inputMode="numeric" value={ageTo} onChange={(event) => setAgeTo(event.target.value)} placeholder="To" />
                        </div>
                        <small>Leave empty for all ages.</small>
                    </div>

                    <div className="questionnaire-create-actions">
                        <button type="button" className="questionnaire-back-button" onClick={() => setShowScreeningSetup(false)}>Back</button>
                        <button
                            type="button"
                            className="questionnaire-create-button"
                            disabled={!screeningName.trim() || !screeningFor}
                            onClick={() => setShowQuestionsSetup(true)}
                        >
                            Next
                        </button>
                    </div>
                </main>
                <footer className="footer-container-fixed">
                    <div className="footer-content">
                        <p className="footer-text">Powered By</p>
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
                        onClick={() => setShowCreateQuestionnaire(false)}
                    >
                        ‹ Set up Questionnaire
                    </button>
                    <div className="questionnaire-steps" aria-label="Questionnaire creation steps">
                        <span className="active">1. Specialty</span>
                        <span>2. Screening</span>
                        <span>3. Questions</span>
                        <span>4. Clinical level</span>
                        <span>5. Review</span>
                    </div>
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
                                }}
                            >
                                {specialty.name}
                            </button>
                        ))}
                    </div>
                    <div className="questionnaire-create-actions">
                        <button type="button" className="questionnaire-back-button" onClick={() => setShowCreateQuestionnaire(false)}>Cancel</button>
                        <button
                            type="button"
                            className="questionnaire-create-button"
                            disabled={!selectedSpecialty}
                            onClick={() => setShowScreeningSetup(true)}
                        >
                            Next
                        </button>
                    </div>
                </main>

                <footer className="footer-container-fixed">
                    <div className="footer-content">
                        <p className="footer-text">Powered By</p>
                        <img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" />
                    </div>
                </footer>
            </div>
        );
    }

    return (
        <div className="questionnaire-home-page">
            <Header1 />

            <main className="questionnaire-home-content">
                <h2>Set up Questionnaire</h2>
                <p className="questionnaire-subtitle">Questionnaires your staff use at screening.</p>

                {isLoadingQuestionnaires && <p className="questionnaire-status">Loading questionnaires...</p>}
                {questionnaireError && <p className="questionnaire-error">{questionnaireError}</p>}

                {!isLoadingQuestionnaires && !questionnaireError && diseaseTypes.map((diseaseType) => (
                    <section className="questionnaire-specialty" key={diseaseType.diseaseType}>
                        <div className="questionnaire-specialty-heading">
                            <h3>{diseaseType.diseaseType}</h3>
                            <button type="button">Retire specialty</button>
                        </div>
                        {diseaseType.subDiseaseTypes.map((subDiseaseType) => (
                            <button type="button" className="questionnaire-list-item" key={subDiseaseType.id}>
                                <span>{questionnaireName(subDiseaseType.description)}</span>
                                <span aria-hidden="true">›</span>
                            </button>
                        ))}
                    </section>
                ))}

                {!isLoadingQuestionnaires && !questionnaireError && diseaseTypes.length === 0 && (
                    <p className="questionnaire-status">No questionnaires are available for this hospital.</p>
                )}

                <button
                    type="button"
                    className="questionnaire-create-button"
                    onClick={() => {
                        setSelectedSpecialty(null);
                        setSpecialtyId(null);
                        setShowCreateQuestionnaire(true);
                    }}
                >
                    + Create new questionnaire
                </button>
                <button type="button" className="questionnaire-back-button" onClick={handleClose}>Back</button>
            </main>

            <footer className="footer-container-fixed">
                <div className="footer-content">
                    <p className="footer-text">Powered By</p>
                    <img src="/assets/Curable logo - rectangle with black text.png" alt="Curable Logo" className="footer-logo" />
                </div>
            </footer>
        </div>
    );
};

export default QuestionnaireSetup;
