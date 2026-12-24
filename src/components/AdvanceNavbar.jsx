import { useState, useEffect } from 'react';
import { FiHome, FiUser, FiBriefcase, FiFolder, FiMail, FiMap } from 'react-icons/fi';
import { FiMenu, FiX } from 'react-icons/fi';

const AdvanceNavbar = () => {
  const [activeSection, setActiveSection] = useState('home');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);

  // Handle scroll to update active section
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolling(true);
      const sections = ['home', 'about', 'experience', 'projects', 'contact', 'roadmap'];

      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const rect = element.getBoundingClientRect();
          if (rect.top <= 100 && rect.bottom >= 100) {
            setActiveSection(section);
            break;
          }
        }
      }

      setTimeout(() => setIsScrolling(false), 100);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Smooth scroll to section
  const scrollToSection = (sectionId) => {
    if (isScrolling) return;

    const element = document.getElementById(sectionId);
    if (element) {
      setIsMobileMenuOpen(false);
      window.scrollTo({
        top: element.offsetTop - 80,
        behavior: 'smooth'
      });
    }
  };

  const navItems = [
    { id: 'home', icon: <FiHome />, label: 'Home' },
    { id: 'about', icon: <FiUser />, label: 'About' },
    { id: 'experience', icon: <FiBriefcase />, label: 'Experience' },
    { id: 'projects', icon: <FiFolder />, label: 'Projects' },
    { id: 'roadmap', icon: <FiMap />, label: 'Roadmap' },
    { id: 'contact', icon: <FiMail />, label: 'Contact' },
  ];

  return (
    <>
      {/* Desktop Navbar */}
      <nav className="hidden md:flex fixed top-0 left-0 right-0 z-50 bg-[#F8E7C9]/85 backdrop-blur-md border-b border-[#0a3d2e]/15 shadow-sm">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <ul className="flex space-x-8">
            {navItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => scrollToSection(item.id)}
                  className={`flex items-center cursor-pointer px-3 py-2 text-sm font-semibold rounded-md transition-all duration-300 ${activeSection === item.id
                      ? 'text-[#0a3d2e] bg-[#0a3d2e]/10 border border-[#0a3d2e]/30 shadow-xs'
                      : 'text-[#1c3a30] hover:text-[#0a3d2e] hover:bg-[#0a3d2e]/5'
                    }`}
                >
                  <span className="mr-2">{item.icon}</span>
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="relative inline-block" style={{ transformStyle: 'preserve-3d', perspective: '1000px' }}>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-visible" style={{ transformStyle: 'preserve-3d' }}>
              <div className="w-[120px] h-[120px] sm:w-[160px] sm:h-[160px]" style={{ transformStyle: 'preserve-3d', transform: 'rotateX(60deg) rotateY(45deg)' }}>
                <div className="absolute inset-0 rounded-full border border-[#0a3d2e]/30 shadow-[0_0_15px_rgba(10,61,46,0.15)]"></div>
                <div className="absolute inset-0 animate-[spin_4s_linear_infinite]" style={{ transformStyle: 'preserve-3d' }}>
                  <div className="absolute top-0 left-1/2 -ml-2 -mt-2 w-4 h-4 rounded-full bg-gradient-to-r from-emerald-500 to-[#0a3d2e] shadow-[0_0_12px_#0a3d2e]" style={{ transform: 'rotateY(-45deg) rotateX(-60deg)' }}></div>
                </div>
                <div className="absolute inset-0 animate-[spin_6s_linear_infinite_reverse]" style={{ transformStyle: 'preserve-3d' }}>
                  <div className="absolute bottom-0 left-1/2 -ml-1.5 -mb-1.5 w-3 h-3 rounded-full bg-gradient-to-r from-amber-600 to-emerald-700 shadow-[0_0_12px_#0a3d2e]" style={{ transform: 'rotateY(-45deg) rotateX(-60deg)' }}></div>
                </div>
              </div>
            </div>
            
            <a
              href="https://safik-self.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="relative group flex items-center px-6 py-2 text-sm font-bold text-[#F8E7C9] bg-[#0a3d2e] border border-[#06261d] rounded-xl transition-all duration-300 hover:-translate-y-1 hover:scale-105 shadow-[0px_4px_0px_0px_#06261d,0px_4px_15px_rgba(10,61,46,0.3)] hover:shadow-[0px_6px_0px_0px_#06261d,0px_8px_20px_rgba(10,61,46,0.4)] active:translate-y-1 active:shadow-[0px_0px_0px_0px_#06261d]"
              style={{ transform: 'translateZ(1px)' }}
            >
              <span className="text-[#F8E7C9] group-hover:text-white transition-all duration-300 font-semibold">3D Website</span>
            </a>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Button */}
      <button
        className="md:hidden fixed top-4 text-3xl left-4 z-50 p-2.5 rounded-lg text-[#0a3d2e] bg-[#F8E7C9]/90 border border-[#0a3d2e]/20 shadow-md backdrop-blur-md"
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      >
        {isMobileMenuOpen ? <FiX size={22} /> : <FiMenu size={22} />}
      </button>

      {/* Mobile 3D Website Button */}
      <div className="md:hidden fixed top-4 right-4 z-50" style={{ transformStyle: 'preserve-3d', perspective: '1000px' }}>
        <a
          href="https://safik-self.vercel.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="relative group flex items-center px-4 py-2 text-xs font-bold text-[#F8E7C9] bg-[#0a3d2e] border border-[#06261d] rounded-xl transition-all duration-300 hover:scale-105 shadow-[0px_3px_0px_0px_#06261d]"
        >
          <span>3D Website</span>
        </a>
      </div>

      {/* Mobile Sidebar */}
      <div
        className={`md:hidden fixed inset-0 z-40 bg-[#0a3d2e]/30 backdrop-blur-xs transition-opacity duration-300 ${isMobileMenuOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
          }`}
        onClick={() => setIsMobileMenuOpen(false)}
      ></div>

      <aside
        className={`md:hidden fixed top-0 left-0 z-40 w-64 h-screen bg-[#F8E7C9] border-r border-[#0a3d2e]/20 shadow-2xl transition-transform duration-300 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex flex-col h-full pt-20 px-4">
          <ul className="space-y-2">
            {navItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => scrollToSection(item.id)}
                  className={`flex items-center w-full px-4 py-3 text-sm font-semibold rounded-md transition-all duration-300 ${activeSection === item.id
                      ? 'text-[#0a3d2e] bg-[#0a3d2e]/15 border border-[#0a3d2e]/30'
                      : 'text-[#1c3a30] hover:text-[#0a3d2e] hover:bg-[#0a3d2e]/10'
                    }`}
                >
                  <span className="mr-3">{item.icon}</span>
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-8 relative" style={{ transformStyle: 'preserve-3d', perspective: '1000px' }}>
            <a
              href="https://safik-self.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="relative group flex items-center justify-center w-full px-4 py-3 text-sm font-bold text-[#F8E7C9] bg-[#0a3d2e] border border-[#06261d] rounded-xl transition-all duration-300 hover:scale-105 shadow-md"
            >
              <span className="mr-2">🌍</span>
              <span>3D Website</span>
            </a>
          </div>
        </div>
      </aside>
    </>
  );
};

export default AdvanceNavbar;