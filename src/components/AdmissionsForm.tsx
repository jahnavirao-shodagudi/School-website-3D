import { FormEvent, useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2 } from 'lucide-react';

interface AdmissionsFormProps {
  preferredWing: string;
}

interface BookingConfirmation {
  referenceId: string;
  parentName: string;
  email: string;
  gradeLevel: string;
  visitFormat: string;
  preferredWing: string;
  preferredDate: string;
}

const GRADE_OPTIONS = [
  'Kindergarten – Grade 2',
  'Grades 3 – 5 (Lower School)',
  'Grades 6 – 8 (Middle School)',
  'Grades 9 – 10 (Upper School)',
  'Grade 11 Transfer',
];

const WING_OPTIONS = [
  'Full 42-Acre Campus Overview',
  'Founders Heritage Hall & Clock Tower',
  'Kepler Innovation & Observatory Wing',
  'Athenaeum Glass Rotunda & Sculpture Plaza',
  'Olympia Barrel-Vault Fieldhouse & Track',
];

const VISIT_FORMATS = [
  'In-Person Private Walk',
  'Student Shadow Day',
  'Executive Campus Briefing',
];

export default function AdmissionsForm({ preferredWing }: AdmissionsFormProps) {
  const [parentName, setParentName] = useState('');
  const [email, setEmail] = useState('');
  const [gradeLevel, setGradeLevel] = useState(GRADE_OPTIONS[2]);
  const [wing, setWing] = useState(WING_OPTIONS[0]);
  const [visitFormat, setVisitFormat] = useState(VISIT_FORMATS[0]);
  const [preferredDate, setPreferredDate] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmation, setConfirmation] =
    useState<BookingConfirmation | null>(null);

  useEffect(() => {
    if (preferredWing) {
      setWing(preferredWing);
      setConfirmation(null);
    }
  }, [preferredWing]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = parentName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setErrorMessage('Please enter a parent or guardian full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage(
        'Please enter a valid email address for visit confirmation.',
      );
      return;
    }
    if (!preferredDate) {
      setErrorMessage('Please select a preferred visit date.');
      return;
    }

    setErrorMessage(null);
    const refNumber = `AB-${Math.floor(100000 + Math.random() * 900000)}`;
    setConfirmation({
      referenceId: refNumber,
      parentName: trimmedName,
      email: trimmedEmail,
      gradeLevel,
      visitFormat,
      preferredWing: wing,
      preferredDate,
    });
  };

  return (
    <section
      id="admissions"
      className="py-20 sm:py-24 bg-[#F8FAFC] border-t border-slate-200"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold text-[#B45309] tracking-wide mb-2">
              04. Admissions & Private Visits
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-950 text-balance">
              Experience the campus in person with our Deans and faculty.
            </h2>
            <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
              Private morning walks are hosted Tuesday through Friday between
              8:30 AM and 2:00 PM while Harkness seminars and fabrication studios
              are active.
            </p>

            <div className="mt-8 border-t border-slate-200 divide-y divide-slate-200">
              <div className="py-4 flex items-baseline justify-between gap-4">
                <span className="text-sm font-medium text-slate-800">
                  Fall 2027 Priority Application
                </span>
                <span className="font-mono text-xs font-semibold text-[#B45309] tabular-nums">
                  January 15, 2027
                </span>
              </div>
              <div className="py-4 flex items-baseline justify-between gap-4">
                <span className="text-sm font-medium text-slate-800">
                  Financial Aid Request Deadline
                </span>
                <span className="font-mono text-xs font-semibold text-[#B45309] tabular-nums">
                  February 1, 2027
                </span>
              </div>
              <div className="py-4 flex items-baseline justify-between gap-4">
                <span className="text-sm font-medium text-slate-800">
                  Admissions Office Direct
                </span>
                <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
                  (617) 555-0194
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-9 shadow-[0_12px_36px_-14px_rgba(15,23,42,0.08)]">
            {confirmation ? (
              <div className="py-4">
                <div className="flex items-center gap-2.5 text-[#1E40AF]">
                  <CheckCircle2 className="w-6 h-6 shrink-0" />
                  <span className="text-sm font-semibold">
                    Private Visit Request Confirmed
                  </span>
                </div>

                <h3 className="mt-3 font-display text-2xl font-semibold text-slate-950">
                  We look forward to welcoming {confirmation.parentName}.
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Our Admissions Office has prepared a tailored campus itinerary
                  and sent confirmation details to{' '}
                  <span className="font-semibold text-slate-950">
                    {confirmation.email}
                  </span>
                  .
                </p>

                <dl className="mt-6 bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <dt className="text-slate-500">Reference Number</dt>
                    <dd className="mt-1 font-mono font-semibold text-[#B45309] tabular-nums">
                      {confirmation.referenceId}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Preferred Date</dt>
                    <dd className="mt-1 font-mono font-semibold text-slate-950 tabular-nums">
                      {confirmation.preferredDate}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Entry Grade</dt>
                    <dd className="mt-1 font-medium text-slate-900">
                      {confirmation.gradeLevel}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Campus Focus</dt>
                    <dd className="mt-1 font-medium text-slate-900">
                      {confirmation.preferredWing}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => setConfirmation(null)}
                  className="mt-6 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Schedule Another Visit
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-slate-950">
                      Schedule a Private Campus Tour
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tailored to your student’s division and academic interests.
                    </p>
                  </div>
                  <CalendarCheck className="w-5 h-5 text-[#B45309] shrink-0" />
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                  >
                    {errorMessage}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="parent-name"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Parent or Guardian Name
                    </label>
                    <input
                      id="parent-name"
                      type="text"
                      required
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      placeholder="Dr. Priya Nair"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-[#1E40AF] focus:ring-2 focus:ring-[#1E40AF]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="parent-email"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="parent-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="family@example.org"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-[#1E40AF] focus:ring-2 focus:ring-[#1E40AF]/15"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="entry-grade"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Prospective Entry Grade
                    </label>
                    <select
                      id="entry-grade"
                      value={gradeLevel}
                      onChange={(e) => setGradeLevel(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-950 focus:outline-none focus:border-[#1E40AF] focus:ring-2 focus:ring-[#1E40AF]/15"
                    >
                      {GRADE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="visit-date"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Preferred Visit Date
                    </label>
                    <input
                      id="visit-date"
                      type="date"
                      required
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-950 font-mono tabular-nums focus:outline-none focus:border-[#1E40AF] focus:ring-2 focus:ring-[#1E40AF]/15"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="campus-wing"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Primary Campus Wing or Studio Focus
                  </label>
                  <select
                    id="campus-wing"
                    value={wing}
                    onChange={(e) => setWing(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-950 focus:outline-none focus:border-[#1E40AF] focus:ring-2 focus:ring-[#1E40AF]/15"
                  >
                    {WING_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                    {!WING_OPTIONS.includes(wing) && (
                      <option value={wing}>{wing}</option>
                    )}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-2">
                    Visit Format
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {VISIT_FORMATS.map((format) => (
                      <button
                        key={format}
                        type="button"
                        onClick={() => setVisitFormat(format)}
                        className={`px-3 py-2.5 text-xs font-medium rounded-lg border text-center transition-colors cursor-pointer whitespace-nowrap ${
                          visitFormat === format
                            ? 'bg-[#1E40AF] text-white border-[#1E40AF] font-semibold'
                            : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {format}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-xs text-slate-500">
                    Confirmed by our Admissions Team within one school day.
                  </p>
                  <button
                    type="submit"
                    className="px-6 py-3 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
                  >
                    Request Campus Tour
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
