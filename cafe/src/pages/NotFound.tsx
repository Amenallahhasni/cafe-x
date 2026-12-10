import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="section">
      <div className="container card pad center-text">
        <p className="kicker">404</p>
        <h2>This cup is <span className="accent">empty</span></h2>
        <p className="muted mt-1">The page you're looking for doesn't exist — but the coffee is still hot.</p>
        <div className="row center mt-2">
          <Link to="/" className="btn btn-primary">Back home</Link>
          <Link to="/menu" className="btn btn-ghost">See the menu</Link>
        </div>
      </div>
    </section>
  );
}
