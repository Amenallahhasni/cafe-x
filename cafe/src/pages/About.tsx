import { Link } from "react-router-dom";
import { CAFE } from "../data/menu";

export default function About() {
  return (
    <section className="section">
      <div className="container">
        <p className="kicker">About</p>
        <h2>The {CAFE.name} <span className="accent">story</span></h2>
        <p className="lead">
          {CAFE.name} began in a garage with a single espresso machine, two friends, and a stubborn belief: coffee should be
          an experience, not a transaction. We spent a year dialling in a roast that tastes like the neighbourhood we love —
          cocoa, toasted hazelnut, and something warm you can't quite name.
        </p>
        <p className="lead">
          Today, every bean is roasted in-house twice a week. The croissant dough starts its 72-hour lamination on Thursday
          mornings. Our team of baristas trains for three months before they touch the morning rush alone — not because the
          machine is hard to run, but because hospitality takes practice.
        </p>
        <div className="stats mt-2">
          <div className="stat"><strong>12</strong><span>single origins</span></div>
          <div className="stat"><strong>48</strong><span>seats, warm light</span></div>
          <div className="stat"><strong>3</strong><span>months of barista training</span></div>
        </div>
        <div className="row-2 mt-2">
          <div className="card pad">
            <h3>What we believe</h3>
            <p className="mt-1"><strong>Slow is fine.</strong> Your pour-over takes four minutes; good things do.</p>
            <p className="mt-1"><strong>Everyone gets greeted.</strong> Regular or first-timer, same smile.</p>
            <p className="mt-1"><strong>Pay it forward.</strong> The suspension board by the door buys coffee for anyone who needs one.</p>
          </div>
          <div className="card pad">
            <h3>Work with us</h3>
            <p className="mt-1">We hire for warmth and train for skill. If that sounds like you, email {CAFE.email} with the subject "I make people's day".</p>
            <Link to="/contact" className="btn btn-ghost mt-2">Contact page</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
