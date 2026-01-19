import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import './LoginPage.css';
import './ForgotPassword.css';
import { http } from '../api/http';

const ForgotPassword = () => {
  const [step, setStep] = useState(1); // 1: email, 2: token+password
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmationMsg, setConfirmationMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");

  // Tahap 1: Kirim email reset password
  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    const inputEmail = e.target.email.value;
    try {
      await http.post('/auth/email-reset-password', { email: inputEmail });
      setEmail(inputEmail);
      setShowConfirmation(true);
      setConfirmationMsg(""); // clear, not used in this modal
    } catch (err) {
      setConfirmationMsg(
        err?.response?.data?.errors?.message ||
        err?.response?.data?.message ||
        'Failed to send reset link. Please try again.'
      );
      setShowConfirmation(true);
    } finally {
      setLoading(false);
    }
  };

  // Tahap 2: Reset password dengan token
  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    const token = e.target.token.value;
    const new_password = e.target.new_password.value;
    const confirm_password = e.target.confirm_password.value;
    try {
      await http.post('/auth/reset-password', {
        new_password,
        confirm_password,
        token,
      });
      setShowConfirmation(true);
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.errors?.message ||
        err?.response?.data?.message ||
        'Failed to reset password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-page-container">
      {/* bubble background (optional, reuse bubble-bg pattern) */}
      <div className="bubble-bg" aria-hidden="true">
        <div className="bubble" style={{ '--size': '220px', '--x': '6%', '--y': '8%', '--duration': '18s', '--scale': '1.05' }} />
        <div className="bubble" style={{ '--size': '160px', '--x': '76%', '--y': '12%', '--duration': '22s', '--scale': '1' }} />
      </div>

      {/* moved heading outside the form box so it sits on top */}
      <div className="forgot-heading">
        <h2 className="forgot-header">Forgot Your Password?</h2>
        <p className="forgot-sub">
          {step === 1
            ? "Enter your registered email address below, and we'll send you a link to reset your password."
            : "Check your email for the reset link. Enter the token and your new password below."}
        </p>
      </div>

      <div className="login-form-box">
        {step === 1 && (
          <form onSubmit={handleEmailSubmit}>
            <label htmlFor="fp-email">Email Address</label>
            <input id="fp-email" name="email" type="email" placeholder="Enter your email, Ex: text@gmail.com" required />

            {errorMsg && <p className="error-msg" style={{ color: 'red', marginTop: 8 }}>{errorMsg}</p>}

            <div className="forgot-actions">
              <button type="submit" className="submit-login-btn" disabled={loading}>{loading ? 'Sending...' : 'Send reset link'}</button>

              {/* inline remember + link row centered */}
              <div className="remember-row" aria-hidden="false">
                <p className="remember-text">Remember your password? <Link to="/login" className="login-link">Back to login</Link> </p>
                
              </div>
            </div>

            {/* Hapus pop up konfirmasi di bawah tombol */}
          </form>
        )}
      </div>

      {/* Confirmation modal overlay (gunakan ini saja) */}
      {showConfirmation && (
        <div className="fp-confirm-overlay" role="dialog" aria-modal="true">
          <div className="fp-confirm-box">
            <h3 className="fp-confirm-heading">Forgot Password</h3>
            <div className="fp-confirm-icon" aria-hidden="true">
              {/* simple check icon */}
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="10" fill="#ddaafb" opacity="0.15"/>
                <path d="M7 13l3 3 7-7" stroke="#ddaafb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <p className="fp-confirm-text">
              {confirmationMsg
                ? confirmationMsg
                : "Check your email! We have sent a password reset link to your email address."}
            </p>
            <div className="fp-confirm-actions">
              <Link to="/login" className="submit-login-btn fp-confirm-home">Back to Login</Link>
              {/* <button className="fp-confirm-close" onClick={() => setShowConfirmation(false)}>Close</button> */}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ForgotPassword;
