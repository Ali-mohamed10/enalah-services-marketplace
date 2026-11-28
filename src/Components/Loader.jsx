import Logo from "../assets/imgs/Logo.webp";

/**
 * Loader — Premium branded page loader.
 * Uses the same global styles defined in index.html to ensure
 * visual consistency and zero code duplication.
 */
export default function Loader() {
  return (
    <div className="initial-loader" role="status">
      <div className="loader-content">
        <img src={Logo} alt="Logo" className="loader-logo" />
        <div className="loader-bar">
          <div className="loader-progress"></div>
        </div>
      </div>
    </div>
  );
}



