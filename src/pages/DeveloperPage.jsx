import React from 'react';
import './DeveloperPage.css';
import aaron from '../assets/aaron.png';
import elvina from '../assets/elvina.png';
import rifki from '../assets/rifki.png';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import BgBubbles from '../components/BgBubbles.jsx';

const DeveloperPage = () => {
  const developers = [
    {
      id: 1,
      name: 'Elvina Huang',
      role: 'UX/UI Designer',
      image: elvina,
    },
    {
      id: 2,
      name: 'Muhammad Rifki',
      role: 'Back-End Developer',
      image: rifki,
    },
    {
      id: 3,
      name: 'Aaron Joseph',
      role: 'Front-End Developer',
      image: aaron,
    }
  ];

  return (
    <>
      <Header />
      <section className="developer-section">
        <BgBubbles />
        <div className="developer-content">
          <h2 className="dev-title">Our Developer</h2>
          <div className="dev-intro-box">
            <p>
              Meet the creative minds behind MUE — a team devoted to blending technology and empathy, creating
              a journaling experience that understands your emotions.
            </p>
          </div>
          <div className="dev-description-box">
            <p>
              The MUE team combines creativity, data, and emotional intelligence to design a platform
              that helps you explore your feelings, understand your moods, and grow emotionally.
              Every detail is crafted with purpose — to make your journaling feel safe, simple, and
              meaningful.
            </p>
          </div>
          <div className="developers-grid">
            {developers.map((dev, index) => (
              <div key={dev.id} className={`dev-card dev-card-${index + 1}`}>
                <p className="dev-card-header">Our Developer</p>
                <div className="dev-image-wrapper">
                  <img
                    src={dev.image}
                    alt={dev.name}
                    className="dev-image"
                  />
                </div>
                <div className="dev-info">
                  <h3 className="dev-name">{dev.name}</h3>
                  <p className="dev-role">{dev.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
};

export default DeveloperPage;
