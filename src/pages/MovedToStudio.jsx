import { useEffect } from 'react';

const STUDIO_URL = 'https://studio.testflow.com.ng';

/** Old Testflow for Everyone links open Studio, which replaced it. */
function MovedToStudio() {
  useEffect(() => {
    window.location.replace(STUDIO_URL);
  }, []);
  return (
    <main className="container" style={{ padding: '96px 20px', textAlign: 'center' }}>
      <p>
        This has moved to <a href={STUDIO_URL}>Testflow Studio</a>.
      </p>
    </main>
  );
}

export default MovedToStudio;
