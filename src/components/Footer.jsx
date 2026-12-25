// import React, { useState } from "react";
import { MdOutlineEmail } from "react-icons/md";
import { CiLinkedin } from "react-icons/ci";
import { FaGithub, FaPaperPlane } from "react-icons/fa";
import { motion } from "framer-motion";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { toast } from "react-toastify";

const Footer = ({ embedded = false }) => {
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success(`Thank you ${formData.name.toUpperCase()} we will connect soon.`)
    console.log("Form submitted:", formData);
    setFormData({ name: "", email: "", message: "" });
  };

  return (
    <footer
      id="contact"
      className={`relative ${embedded ? 'pt-16 pb-10' : 'min-h-screen pt-28 pb-10'} text-[#132a22] overflow-hidden flex flex-col justify-between`}
    >
      <div className="relative z-10 max-w-6xl w-full mx-auto px-6 my-auto grid md:grid-cols-3 gap-10 items-center">
        {/* -------- Left: Contact Info -------- */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-2xl md:text-3xl font-medium text-[#0a3d2e] mb-3">
            Let’s Connect
          </h2>
          <p className="text-sm text-[#3d5a50] mb-6 font-medium leading-relaxed">
            I’m always open to new opportunities and collaborations. Drop me a
            message — I’ll get back to you soon.
          </p>
          {embedded && (
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 mb-5 px-4 py-1.5 rounded-full bg-[#0a3d2e] text-[#F8E7C9] text-xs font-medium hover:bg-[#06261d] transition-colors"
            >
              <span>Open Project Inquiry Studio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}

          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-3">
              <MdOutlineEmail className="text-[#0a3d2e] text-lg" />
              <a
                href="mailto:ytsafik2@gmail.com"
                className="text-[#132a22] hover:text-[#0a3d2e] font-medium transition-colors"
              >
                ytsafik2@gmail.com
              </a>
            </li>
            <li className="flex items-center gap-3">
              <CiLinkedin className="text-[#0a3d2e] text-lg font-medium" />
              <a
                href="https://linkedin.com/in/mdsafik28/"
                target="_blank"
                rel="noreferrer"
                className="text-[#132a22] hover:text-[#0a3d2e] font-medium transition-colors"
              >
                linkedin.com/in/mdsafik28
              </a>
            </li>
            <li className="flex items-center gap-3">
              <FaGithub className="text-[#0a3d2e] text-lg" />
              <a
                href="https://github.com/safik-786"
                target="_blank"
                rel="noreferrer"
                className="text-[#132a22] hover:text-[#0a3d2e] font-medium transition-colors"
              >
                github.com/safik-786
              </a>
            </li>
          </ul>
        </motion.div>

        {/* -------- Center: Contact Form -------- */}
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="bg-[#F8E7C9]/90 backdrop-blur-lg rounded-2xl p-6 border border-[#0a3d2e]/20 shadow-sm"
        >
          <h3 className="text-[#0a3d2e] text-lg font-medium mb-4">
            Quick Message
          </h3>

          <div className="space-y-3">
            <input
              type="text"
              name="name"
              placeholder="Your Name"
              value={formData.name}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 bg-white/70 border border-[#0a3d2e]/30 rounded-md text-[#132a22] text-sm focus:border-[#0a3d2e] focus:ring-1 focus:ring-[#0a3d2e] outline-none transition placeholder:text-[#3d5a50]/70"
            />
            <input
              type="email"
              name="email"
              placeholder="Your Email"
              value={formData.email}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 bg-white/70 border border-[#0a3d2e]/30 rounded-md text-[#132a22] text-sm focus:border-[#0a3d2e] focus:ring-1 focus:ring-[#0a3d2e] outline-none transition placeholder:text-[#3d5a50]/70"
            />
            <textarea
              name="message"
              placeholder="Your Message"
              rows="3"
              value={formData.message}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 bg-white/70 border border-[#0a3d2e]/30 rounded-md text-[#132a22] text-sm focus:border-[#0a3d2e] focus:ring-1 focus:ring-[#0a3d2e] outline-none transition placeholder:text-[#3d5a50]/70 resize-none"
            />
          </div>

          <motion.button
            type="submit"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full mt-4 bg-[#0a3d2e] text-[#F8E7C9] text-sm font-medium py-2 rounded-md hover:bg-[#06261d] transition-all duration-200 flex items-center justify-center gap-2 shadow-md cursor-pointer"
          >
            Send Message <FaPaperPlane className="w-3 h-3" />
          </motion.button>
        </motion.form>

        {/* -------- Right: Embedded Map -------- */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="rounded-2xl overflow-hidden border border-[#0a3d2e]/25 shadow-md"
        >
          <iframe
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2689.3489471800904!2d85.81161057339955!3d20.02975622134336!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a19bbab51d6ffd5%3A0xadc298b04863a15b!2zTUFTSklELUFMLVFBU0lNIC8g2YXYs9is2K8g2KfZhNmC2KfYs9mF24w!5e1!3m2!1sen!2sin!4v1740899022821!5m2!1sen!2sin"
            width="100%"
            height="250"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title="Bhubaneswar Location"
          />
        </motion.div>
      </div>

      {/* -------- Footer Bottom -------- */}
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="relative z-10 text-center mt-12 text-xs text-[#3d5a50] border-t border-[#0a3d2e]/20 pt-6"
      >
        © {new Date().getFullYear()} <span className="text-[#0a3d2e] font-medium">Safik</span>. All rights reserved.
      </motion.div>
    </footer>
  );
};

export default Footer;




