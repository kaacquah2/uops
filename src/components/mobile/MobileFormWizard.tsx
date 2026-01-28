import { ReactNode, useState } from 'react';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import TouchButton from './TouchButton';
import { useIsMobile } from '../../hooks/useMediaQuery';

interface Step {
  title: string;
  description?: string;
  content: ReactNode;
  validate?: () => boolean | Promise<boolean>;
}

interface MobileFormWizardProps {
  steps: Step[];
  onComplete: () => void | Promise<void>;
  onCancel?: () => void;
}

/**
 * Mobile-optimized multi-step form wizard
 * - Breaks complex forms into manageable steps
 * - Shows progress visually
 * - Touch-friendly navigation
 */
export default function MobileFormWizard({
  steps,
  onComplete,
  onCancel,
}: MobileFormWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isMobile = useIsMobile();

  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === steps.length - 1;
  const progress = ((currentStep + 1) / steps.length) * 100;

  const handleNext = async () => {
    const currentStepData = steps[currentStep];
    
    // Validate current step if validation function provided
    if (currentStepData.validate) {
      const isValid = await currentStepData.validate();
      if (!isValid) return;
    }

    if (isLastStep) {
      setIsSubmitting(true);
      try {
        await onComplete();
      } finally {
        setIsSubmitting(false);
      }
    } else {
      setCurrentStep(currentStep + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    if (!isFirstStep) {
      setCurrentStep(currentStep - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Progress Header */}
      <div className="sticky top-0 z-10 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="px-4 py-4">
          {/* Progress Bar */}
          <div className="mb-3">
            <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
              <span>Step {currentStep + 1} of {steps.length}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary-600 transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>

          {/* Step Title */}
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {steps[currentStep].title}
          </h2>
          {steps[currentStep].description && (
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {steps[currentStep].description}
            </p>
          )}
        </div>

        {/* Step Indicators (Mobile) */}
        {isMobile && (
          <div className="flex items-center justify-center gap-2 px-4 pb-3">
            {steps.map((_, index) => (
              <div
                key={index}
                className={`h-2 flex-1 max-w-[40px] rounded-full transition-all ${
                  index === currentStep
                    ? 'bg-primary-600'
                    : index < currentStep
                    ? 'bg-primary-400'
                    : 'bg-gray-300 dark:bg-gray-600'
                }`}
              ></div>
            ))}
          </div>
        )}
      </div>

      {/* Form Content */}
      <div className="flex-1 px-4 py-6">
        <div className="max-w-2xl mx-auto">
          {steps[currentStep].content}
        </div>
      </div>

      {/* Navigation Footer */}
      <div className="sticky bottom-0 z-10 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 shadow-lg">
        <div className="px-4 py-4 flex items-center gap-3">
          {!isFirstStep && (
            <TouchButton
              variant="ghost"
              size="lg"
              icon={<ChevronLeft size={20} />}
              onClick={handleBack}
              disabled={isSubmitting}
            >
              Back
            </TouchButton>
          )}

          {onCancel && isFirstStep && (
            <TouchButton
              variant="ghost"
              size="lg"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </TouchButton>
          )}

          <div className="flex-1"></div>

          <TouchButton
            variant="primary"
            size="lg"
            onClick={handleNext}
            disabled={isSubmitting}
            icon={
              isLastStep ? (
                <Check size={20} />
              ) : (
                <ChevronRight size={20} />
              )
            }
          >
            {isSubmitting ? 'Submitting...' : isLastStep ? 'Complete' : 'Next'}
          </TouchButton>
        </div>
      </div>
    </div>
  );
}
