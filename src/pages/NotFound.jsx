import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: '70vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '2rem',
        gap: '0.75rem',
      }}
    >
      <p style={{ fontSize: '4rem', fontWeight: 700, margin: 0, color: '#1f4d3a' }}>404</p>
      <h1 style={{ fontSize: '1.5rem', margin: 0 }}>This page doesn't exist</h1>
      <p style={{ color: '#555', margin: 0 }}>
        The link may be wrong or the page was moved.
      </p>
      <Link
        to="/"
        style={{
          marginTop: '1rem',
          padding: '0.6rem 1.2rem',
          background: '#1f4d3a',
          color: '#fff',
          borderRadius: '8px',
          textDecoration: 'none',
        }}
      >
        Back to Home
      </Link>
    </main>
  );
}