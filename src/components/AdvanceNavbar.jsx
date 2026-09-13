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
      <nav className="hidden md:flex fixed top-0 left-0 right-0 z-50 bg-violet-950/20 bg-opacity-90 backdrop-blur-sm border-b border-indigo-900/30">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <ul className="flex space-x-8">
            {navItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => scrollToSection(item.id)}
                  className={`flex items-center cursor-pointer px-3 py-2 text-sm font-medium rounded-md transition-all duration-300 ${activeSection === item.id
                      ? 'text-indigo-400 bg-indigo-900/20 border border-indigo-800/50'
                      : 'text-gray-300 hover:text-indigo-300 hover:bg-gray-800'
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
                <div className="absolute inset-0 rounded-full border border-indigo-500/50 shadow-[0_0_15px_rgba(99,102,241,0.2)]"></div>
                <div className="absolute inset-0 animate-[spin_4s_linear_infinite]" style={{ transformStyle: 'preserve-3d' }}>
                  <div className="absolute top-0 left-1/2 -ml-2 -mt-2 w-4 h-4 rounded-full bg-gradient-to-r from-cyan-300 to-blue-500 shadow-[0_0_15px_#22d3ee]" style={{ transform: 'rotateY(-45deg) rotateX(-60deg)' }}></div>
                </div>
                <div className="absolute inset-0 animate-[spin_6s_linear_infinite_reverse]" style={{ transformStyle: 'preserve-3d' }}>
                  <div className="absolute bottom-0 left-1/2 -ml-1.5 -mb-1.5 w-3 h-3 rounded-full bg-gradient-to-r from-purple-300 to-pink-500 shadow-[0_0_15px_#d946ef]" style={{ transform: 'rotateY(-45deg) rotateX(-60deg)' }}></div>
                </div>
              </div>
            </div>
            
            <a
              href="https://safik-self.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="relative group flex items-center px-6 py-2 text-sm font-bold text-white bg-slate-900 border border-indigo-500/50 rounded-xl transition-all duration-300 hover:-translate-y-1 hover:scale-105 shadow-[0px_5px_0px_0px_#3730a3,0px_0px_15px_rgba(99,102,241,0.5)] hover:shadow-[0px_7px_0px_0px_#3730a3,0px_0px_25px_rgba(99,102,241,0.8)] active:translate-y-1 active:shadow-[0px_0px_0px_0px_#3730a3]"
              style={{ transform: 'translateZ(1px)' }}
            >
              <span className="bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent group-hover:from-white group-hover:to-white transition-all duration-300">3D Website</span>
            </a>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Button */}
      <button
        className="md:hidden fixed top-4 drop-shadow-[0_0_10px_#ffffff] text-4xl left-4 z-50 p-3 rounded-md  text-indigo-200   shadow-lg"
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      >
        {isMobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
      </button>

      {/* Mobile 3D Website Button */}
      <div className="md:hidden fixed top-5 right-4 z-50" style={{ transformStyle: 'preserve-3d', perspective: '1000px' }}>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-visible" style={{ transformStyle: 'preserve-3d' }}>
          <div className="w-[100px] h-[100px]" style={{ transformStyle: 'preserve-3d', transform: 'rotateX(60deg) rotateY(45deg)' }}>
            <div className="absolute inset-0 rounded-full border border-indigo-500/50 shadow-[0_0_15px_rgba(99,102,241,0.2)]"></div>
            <div className="absolute inset-0 animate-[spin_4s_linear_infinite]" style={{ transformStyle: 'preserve-3d' }}>
              <div className="absolute top-0 left-1/2 -ml-1.5 -mt-1.5 w-3 h-3 rounded-full bg-gradient-to-r from-cyan-300 to-blue-500 shadow-[0_0_15px_#22d3ee]" style={{ transform: 'rotateY(-45deg) rotateX(-60deg)' }}></div>
            </div>
            <div className="absolute inset-0 animate-[spin_6s_linear_infinite_reverse]" style={{ transformStyle: 'preserve-3d' }}>
              <div className="absolute bottom-0 left-1/2 -ml-1 -mb-1 w-2 h-2 rounded-full bg-gradient-to-r from-purple-300 to-pink-500 shadow-[0_0_15px_#d946ef]" style={{ transform: 'rotateY(-45deg) rotateX(-60deg)' }}></div>
            </div>
          </div>
        </div>
        
        <a
          href="https://safik-self.vercel.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="relative group flex items-center px-4 py-2 text-xs font-bold text-white bg-slate-900 border border-indigo-500/50 rounded-xl transition-all duration-300 hover:-translate-y-1 hover:scale-105 shadow-[0px_4px_0px_0px_#3730a3,0px_0px_10px_rgba(99,102,241,0.5)] active:translate-y-1 active:shadow-[0px_0px_0px_0px_#3730a3]"
          style={{ transform: 'translateZ(1px)' }}
        >
          <span className="bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent group-hover:from-white group-hover:to-white transition-all duration-300">3D Website</span>
        </a>
      </div>

      {/* Mobile Sidebar */}
      <div
        className={`md:hidden fixed inset-0 z-40 bg-gray-900/80 backdrop-blur-sm transition-opacity duration-300 ${isMobileMenuOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
          }`}
        onClick={() => setIsMobileMenuOpen(false)}
      ></div>

      <aside
        className={`md:hidden fixed top-0 left-0 z-40 w-64 h-screen bg-gray-900  transition-transform duration-300 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex flex-col h-full pt-20 px-4">
          <ul className="space-y-2">
            {navItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => scrollToSection(item.id)}
                  className={`flex items-center w-full px-4 py-3 text-sm font-medium rounded-md transition-all duration-300 ${activeSection === item.id
                      ? 'text-indigo-400 bg-indigo-900/20 border border-indigo-800/50'
                      : 'text-gray-300 hover:text-indigo-300 hover:bg-gray-800'
                    }`}
                >
                  <span className="mr-3">{item.icon}</span>
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-8 relative" style={{ transformStyle: 'preserve-3d', perspective: '1000px' }}>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-visible" style={{ transformStyle: 'preserve-3d' }}>
              <div className="w-[140px] h-[140px]" style={{ transformStyle: 'preserve-3d', transform: 'rotateX(60deg) rotateY(45deg)' }}>
                <div className="absolute inset-0 rounded-full border border-indigo-500/50 shadow-[0_0_15px_rgba(99,102,241,0.2)]"></div>
                <div className="absolute inset-0 animate-[spin_4s_linear_infinite]" style={{ transformStyle: 'preserve-3d' }}>
                  <div className="absolute top-0 left-1/2 -ml-2 -mt-2 w-4 h-4 rounded-full bg-gradient-to-r from-cyan-300 to-blue-500 shadow-[0_0_15px_#22d3ee]" style={{ transform: 'rotateY(-45deg) rotateX(-60deg)' }}></div>
                </div>
                <div className="absolute inset-0 animate-[spin_6s_linear_infinite_reverse]" style={{ transformStyle: 'preserve-3d' }}>
                  <div className="absolute bottom-0 left-1/2 -ml-1.5 -mb-1.5 w-3 h-3 rounded-full bg-gradient-to-r from-purple-300 to-pink-500 shadow-[0_0_15px_#d946ef]" style={{ transform: 'rotateY(-45deg) rotateX(-60deg)' }}></div>
                </div>
              </div>
            </div>

            <a
              href="https://safik-self.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="relative group flex items-center justify-center w-full px-4 py-3 text-sm font-bold text-white bg-slate-900 border border-indigo-500/50 rounded-xl transition-all duration-300 hover:-translate-y-1 hover:scale-105 shadow-[0px_5px_0px_0px_#3730a3,0px_0px_15px_rgba(99,102,241,0.5)] hover:shadow-[0px_7px_0px_0px_#3730a3,0px_0px_25px_rgba(99,102,241,0.8)] active:translate-y-1 active:shadow-[0px_0px_0px_0px_#3730a3]"
              style={{ transform: 'translateZ(1px)' }}
            >
              <span className="mr-2 group-hover:animate-bounce">🌍</span>
              <span className="bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent group-hover:from-white group-hover:to-white transition-all duration-300">3D Website</span>
            </a>
          </div>
        </div>
      </aside>
    </>
  );
};

export default AdvanceNavbar;