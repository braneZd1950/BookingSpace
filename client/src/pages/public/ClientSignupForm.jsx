import { useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useRegisterMutation } from '../../api/authApi.js';
import PasswordField from '../../components/PasswordField.jsx';
import { CUSTOMER_BROWSE_PATH } from '../../lib/customerBrowsePath.js';
import { isEmail } from '../../lib/isEmail.js';
import { passwordPolicyError } from '../../lib/passwordPolicy.js';
import './BusinessSignupForm.scss';
import './ClientSignupForm.scss';

const TOKEN_KEY = 'bookingspace.token';
const SESSION_KEY = 'bookingspace.session';

function localProblems(values) {
  const problems = {};
  if (!values.name.trim()) problems.name = 'Upišite ime.';
  if (!isEmail(values.email.trim())) problems.email = 'Upišite ispravnu e-poštu.';
  const passwordError = passwordPolicyError(values.password);
  if (passwordError) problems.password = passwordError;
  if (!values.passwordAgain) {
    problems.passwordAgain = 'Potvrdite lozinku.';
  } else if (values.password !== values.passwordAgain) {
    problems.passwordAgain = 'Lozinke se ne podudaraju.';
  }
  if (!values.acceptTerms) {
    problems.acceptTerms = 'Prihvatite privatnost i uvjete korištenja.';
  }
  return problems;
}

/**
 * Registracija civilnog korisnika (CUSTOMER) — nije partner.
 */
export default function ClientSignupForm({ className = '' }) {
  const navigate = useNavigate();
  const formId = useId();
  const [register, { isLoading }] = useRegisterMutation();
  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    passwordAgain: '',
    acceptTerms: false,
  });
  const [problems, setProblems] = useState({});
  const [formError, setFormError] = useState('');

  const ids = {
    nameError: `${formId}-name-error`,
    emailError: `${formId}-email-error`,
    passwordHint: `${formId}-password-hint`,
    passwordError: `${formId}-password-error`,
    passwordAgainError: `${formId}-password-again-error`,
    termsError: `${formId}-terms-error`,
    formError: `${formId}-form-error`,
  };

  function update(key, value) {
    setValues((current) => ({ ...current, [key]: value }));
    setProblems((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function onSubmit(event) {
    event.preventDefault();
    const nextProblems = localProblems(values);
    setProblems(nextProblems);
    setFormError('');
    if (Object.keys(nextProblems).length) return;

    try {
      const result = await register({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        role: 'CUSTOMER',
      }).unwrap();

      localStorage.setItem(TOKEN_KEY, result.token);
      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          name: result.user.name,
          email: result.user.email,
          role: result.user.role,
          detail: 'Račun korisnika je otvoren.',
        }),
      );
      navigate(CUSTOMER_BROWSE_PATH, { replace: true });
    } catch (error) {
      if (error?.status === 'FETCH_ERROR') {
        setFormError('Poslužitelj nije dostupan. Pokušajte ponovno za trenutak.');
        return;
      }
      if (error?.data?.code === 'EMAIL_TAKEN') {
        setFormError('Ova e-pošta je već registrirana.');
        return;
      }
      setFormError(error?.data?.message || 'Registracija nije uspjela. Pokušajte ponovno.');
    }
  }

  return (
    <form
      className={`biz-form biz-form--client ${className}`.trim()}
      onSubmit={onSubmit}
      noValidate
      aria-describedby={formError ? ids.formError : undefined}
    >
      <div className="biz-form__group">
        <p className="biz-form__group-label">Vaši podaci</p>
        <div className="biz-form__fields biz-form__fields--pair">
          <label className="biz-form__field">
            Ime
            <input
              name="name"
              autoComplete="name"
              value={values.name}
              onChange={(event) => update('name', event.target.value)}
              aria-invalid={Boolean(problems.name)}
              aria-describedby={problems.name ? ids.nameError : undefined}
            />
            {problems.name ? (
              <span className="biz-form__error" id={ids.nameError} role="alert">
                {problems.name}
              </span>
            ) : null}
          </label>

          <label className="biz-form__field">
            E-pošta
            <input
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={values.email}
              onChange={(event) => update('email', event.target.value)}
              aria-invalid={Boolean(problems.email)}
              aria-describedby={problems.email ? ids.emailError : undefined}
            />
            {problems.email ? (
              <span className="biz-form__error" id={ids.emailError} role="alert">
                {problems.email}
              </span>
            ) : null}
          </label>
        </div>
      </div>

      <div className="biz-form__group">
        <p className="biz-form__group-label">Lozinka</p>
        <div className="biz-form__fields">
          <PasswordField
            label="Lozinka"
            className="biz-form__password biz-form__field"
            wrapClassName="biz-form__password-wrap"
            buttonClassName="biz-form__eye"
            name="password"
            autoComplete="new-password"
            value={values.password}
            onChange={(event) => update('password', event.target.value)}
            invalid={Boolean(problems.password)}
            aria-describedby={[ids.passwordHint, problems.password ? ids.passwordError : null]
              .filter(Boolean)
              .join(' ')}
          />
          <p className="biz-form__hint" id={ids.passwordHint}>
            Najmanje 10 znakova, veliko i malo slovo, brojka i simbol.
          </p>
          {problems.password ? (
            <span className="biz-form__error" id={ids.passwordError} role="alert">
              {problems.password}
            </span>
          ) : null}

          <PasswordField
            label="Ponovite lozinku"
            className="biz-form__password biz-form__field"
            wrapClassName="biz-form__password-wrap"
            buttonClassName="biz-form__eye"
            name="passwordAgain"
            autoComplete="new-password"
            value={values.passwordAgain}
            onChange={(event) => update('passwordAgain', event.target.value)}
            invalid={Boolean(problems.passwordAgain)}
            aria-describedby={problems.passwordAgain ? ids.passwordAgainError : undefined}
          />
          {problems.passwordAgain ? (
            <span className="biz-form__error" id={ids.passwordAgainError} role="alert">
              {problems.passwordAgain}
            </span>
          ) : null}
        </div>
      </div>

      <label className="biz-form__consent">
        <span className="biz-form__switch">
          <input
            type="checkbox"
            checked={values.acceptTerms}
            onChange={(event) => update('acceptTerms', event.target.checked)}
            aria-invalid={Boolean(problems.acceptTerms)}
            aria-describedby={problems.acceptTerms ? ids.termsError : undefined}
          />
          <span aria-hidden="true" />
        </span>
        <span>
          Prihvaćam{' '}
          <Link to="/privatnost" target="_blank" rel="noreferrer">
            pravila privatnosti
          </Link>{' '}
          i{' '}
          <Link to="/uvjeti" target="_blank" rel="noreferrer">
            uvjete korištenja
          </Link>
          .
        </span>
      </label>
      {problems.acceptTerms ? (
        <span className="biz-form__error" id={ids.termsError} role="alert">
          {problems.acceptTerms}
        </span>
      ) : null}

      {formError ? (
        <p className="biz-form__form-error" id={ids.formError} role="alert">
          {formError}
        </p>
      ) : null}

      <button className="biz-form__submit" type="submit" disabled={isLoading}>
        {isLoading ? 'Otvaramo račun…' : 'Registrirajte se'}
      </button>
    </form>
  );
}
