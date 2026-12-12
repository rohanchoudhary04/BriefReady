import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from '@/components/layout/BrandMark';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useAuth } from '@/hooks/useAuth';

type InfoModalType = 'privacy' | 'contact' | null;

export function LandingFooter() {
  const { enterGuestDemo } = useAuth();
  const [activeModal, setActiveModal] = useState<InfoModalType>(null);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      <footer className="bg-[#F8FAFC] py-12 sm:py-16">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 sm:px-6 md:flex-row md:items-start md:justify-between lg:px-8">
          <div className="max-w-xs">
            <Link
              to="/"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              <BrandMark theme="light" />
            </Link>
            <p className="mt-3 text-xs leading-relaxed text-[#64748B]">
              AI-powered Project Requirement Clarification Platform for turning
              unclear ideas into structured briefs and deliverables.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:gap-12">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#172033] uppercase">
                Product
              </p>
              <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('features')}
                    className="transition-colors hover:text-[#172033] cursor-pointer"
                  >
                    Features
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('how-it-works')}
                    className="transition-colors hover:text-[#172033] cursor-pointer"
                  >
                    How It Works
                  </button>
                </li>
                <li>
                  <Link
                    to="/app/dashboard"
                    onClick={() => enterGuestDemo()}
                    className="transition-colors hover:text-[#172033]"
                  >
                    Explore Demo
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold tracking-wider text-[#172033] uppercase">
                Company
              </p>
              <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('about')}
                    className="transition-colors hover:text-[#172033] cursor-pointer"
                  >
                    About
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('privacy')}
                    className="transition-colors hover:text-[#172033] cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('contact')}
                    className="transition-colors hover:text-[#172033] cursor-pointer"
                  >
                    Contact
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-6xl border-t border-[#E2E8F0] px-4 pt-6 sm:px-6">
          <p className="text-xs text-[#64748B]">
            © {new Date().getFullYear()} BriefReady. Built for clear project
            planning.
          </p>
        </div>
      </footer>

      <Modal
        open={activeModal === 'privacy'}
        onOpenChange={(open) => !open && setActiveModal(null)}
        title="Privacy Policy"
        description="How BriefReady handles project descriptions and demo data."
        size="sm"
        footer={
          <Button size="sm" onClick={() => setActiveModal(null)}>
            Got it
          </Button>
        }
      >
        <div className="space-y-3 text-sm leading-relaxed text-[#64748B]">
          <p>
            BriefReady processes project descriptions strictly to analyze
            requirements, generate clarification questions, and compile project
            briefs.
          </p>
          <p>
            Guest Demo mode runs in an isolated evaluation session using sample
            projects so hackathon judges can test the platform without sharing
            personal data.
          </p>
        </div>
      </Modal>

      <Modal
        open={activeModal === 'contact'}
        onOpenChange={(open) => !open && setActiveModal(null)}
        title="Contact BriefReady"
        description="Get in touch with the product team."
        size="sm"
        footer={
          <Button size="sm" onClick={() => setActiveModal(null)}>
            Close
          </Button>
        }
      >
        <div className="space-y-3 text-sm leading-relaxed text-[#64748B]">
          <p>
            Want to test BriefReady right away? Launch the Guest Demo workspace
            or create an account to manage your own project briefs.
          </p>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#172033]">
            <p className="font-semibold">Workspace Support</p>
            <p className="mt-1 text-[#64748B]">
              Use the in-app Settings page to inspect AI integration status or
              reset sample demo projects.
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
}
