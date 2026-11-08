import type { FC } from 'react';
import { ArrowLeft, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

interface SectionPlaceholderProps {
  title: string;
  description: string;
  phase: string;
}

export const SectionPlaceholder: FC<SectionPlaceholderProps> = ({
  title,
  description,
  phase,
}) => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm text-accent-blue hover:text-accent-blueLight transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>

      <div className="bg-admin-surface border border-admin-border rounded-xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-accent-blue/15 border border-accent-blue/30 mx-auto flex items-center justify-center text-accent-blue">
          <Clock className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-text-primary">{title}</h2>
        <p className="text-sm text-text-secondary max-w-lg mx-auto leading-relaxed">
          {description}
        </p>
        <div className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-admin-bg border border-admin-border text-accent-purple">
          Scheduled for {phase} per DEVELOPMENT_ROADMAP.md
        </div>
      </div>
    </div>
  );
};
