import React from 'react';

interface RegistrationStepperProps {
  currentStep: number;
}

const STEPS = [
  { number: 1, label: 'Enrollment' },
  { number: 2, label: 'Disease Details' },
  { number: 3, label: 'General Details' },
  { number: 4, label: 'Medical Details' },
  { number: 5, label: 'Family Personal' },
  { number: 6, label: 'Family Medical' },
];

const RegistrationStepper: React.FC<RegistrationStepperProps> = ({ currentStep }) => {
  const totalSteps = STEPS.length;
  const clampedStep = Math.min(Math.max(currentStep, 1), totalSteps);
  const currentStepInfo = STEPS[clampedStep - 1];
  const progressPercent = totalSteps > 1 ? ((clampedStep - 1) / (totalSteps - 1)) * 100 : 100;

  return (
    <nav className="reg-stepper" aria-label="Patient registration progress">
      {/* Desktop horizontal stepper */}
      <div className="reg-stepper-desktop">
        <div className="reg-stepper-track" aria-hidden="true">
          <div className="reg-stepper-track-fill" style={{ width: `${progressPercent}%` }} />
        </div>
        <ol className="reg-stepper-list">
          {STEPS.map((step) => {
            const isCompleted = step.number < clampedStep;
            const isActive = step.number === clampedStep;
            const stateClass = isCompleted ? 'is-completed' : isActive ? 'is-active' : 'is-upcoming';

            return (
              <li
                key={step.number}
                className={`reg-stepper-item ${stateClass}`}
                aria-current={isActive ? 'step' : undefined}
              >
                <span className="reg-stepper-circle">
                  {isCompleted ? (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M3.5 8.5L6.5 11.5L12.5 4.5"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    step.number
                  )}
                </span>
                <span className="reg-stepper-label">{step.label}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Mobile compact progress indicator */}
      <div className="reg-stepper-mobile">
        <div className="reg-stepper-mobile-top">
          <span className="reg-stepper-mobile-badge">
            Step {clampedStep} of {totalSteps}
          </span>
          <span className="reg-stepper-mobile-title">{currentStepInfo.label}</span>
        </div>
        <div className="reg-stepper-mobile-bar" role="progressbar" aria-valuenow={clampedStep} aria-valuemin={1} aria-valuemax={totalSteps}>
          <div
            className="reg-stepper-mobile-fill"
            style={{ width: `${(clampedStep / totalSteps) * 100}%` }}
          />
        </div>
      </div>
    </nav>
  );
};

export default RegistrationStepper;
