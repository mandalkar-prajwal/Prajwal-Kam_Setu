import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export const NotFoundPage: React.FC = () => (
  <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-100 text-navy-800">
      <Compass className="h-8 w-8" />
    </div>
    <h1 className="mt-6 text-4xl font-extrabold text-navy-900">404 — Page Not Found</h1>
    <p className="mt-2 text-sm text-slate-600">
      The page or worker profile link you requested could not be found.
    </p>
    <div className="mt-6 flex gap-3">
      <Link to="/" className="btn-primary">
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>
      <Link to="/workers" className="btn-outline">
        Find Workers
      </Link>
    </div>
  </div>
);
