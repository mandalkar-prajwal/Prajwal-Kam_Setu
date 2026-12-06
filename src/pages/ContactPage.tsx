import React, { useState } from 'react';
import { Mail, MapPin, Phone, Send } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export const ContactPage: React.FC = () => {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || message.trim().length < 10) {
      showToast('Please fill in your name, valid email, and a message (at least 10 characters).', 'error');
      return;
    }
    setSent(true);
    showToast('Thank you! Your inquiry has been recorded.', 'success');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-navy-900">Contact KAAM-SETU AI</h1>
      <p className="mt-2 text-sm text-slate-600">
        Questions about worker onboarding, enterprise hiring, or verification governance? Reach out to our team.
      </p>

      <div className="mt-8 grid gap-8 md:grid-cols-5">
        <div className="space-y-4 md:col-span-2">
          <div className="card-surface p-5 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 text-emerald-600" />
              <div>
                <p className="font-bold text-navy-900">Email Support</p>
                <p className="text-slate-600">support@kaamsetu.in</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 text-emerald-600" />
              <div>
                <p className="font-bold text-navy-900">Helpline (Mon–Sat)</p>
                <p className="text-slate-600">+91 20 0000 1234 (Sample Helpline)</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 text-emerald-600" />
              <div>
                <p className="font-bold text-navy-900">Operations Hub</p>
                <p className="text-slate-600">Pune, Maharashtra, India</p>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card-surface space-y-4 p-6 md:col-span-3">
          {sent ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
              <h2 className="text-lg font-bold text-emerald-900">Inquiry Received</h2>
              <p className="mt-1 text-sm text-emerald-800">
                Thank you, {name}. Our support team will follow up at {email}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setMessage('');
                }}
                className="btn-outline mt-4"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <>
              <div>
                <label className="text-xs font-semibold text-slate-600">Your Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field mt-1"
                  placeholder="Enter full name"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field mt-1"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Message</label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="input-field mt-1"
                  placeholder="How can we help?"
                />
              </div>
              <button type="submit" className="btn-primary">
                <Send className="h-4 w-4" />
                Send Message
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
};
