import { useEffect, useState, type ReactNode, type ComponentType } from "react";

type Pos = { x: number; y: number };

/* ── the same logic, three ways ── */

// 1) custom hook (the modern way)
function useMouse(): Pos {
  const [pos, setPos] = useState<Pos>({ x: 0, y: 0 });
  useEffect(() => {
    const h = (e: MouseEvent) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", h);
    return () => window.removeEventListener("mousemove", h);
  }, []);
  return pos;
}

// 2) render prop (function-as-child)
function MouseTracker({ children }: { children: (pos: Pos) => ReactNode }) {
  const pos = useMouse();
  return <>{children(pos)}</>;
}

// 3) higher-order component
function withMouse<P extends { mouse: Pos }>(Wrapped: ComponentType<P>) {
  return function WithMouse(props: Omit<P, "mouse">) {
    const mouse = useMouse();
    return <Wrapped {...(props as P)} mouse={mouse} />;
  };
}

// a couple more hooks, to show flat composition
function useToggle(initial = false) {
  const [on, setOn] = useState(initial);
  return [on, () => setOn((o) => !o)] as const;
}
function useWindowSize() {
  const [s, setS] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const h = () => setS({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);
  return s;
}

function Dot({ pos, label }: { pos: Pos; label: string }) {
  return <div className="coords"><span className="lbl">{label}</span><b className="mono">{pos.x}, {pos.y}</b></div>;
}
const DotWithMouse = withMouse(function ({ mouse }: { mouse: Pos }) {
  return <Dot pos={mouse} label="HOC · withMouse" />;
});

export default function App() {
  const hookPos = useMouse();
  const [on, toggle] = useToggle(false);
  const size = useWindowSize();

  return (
    <div className="wrap">
      <header>
        <h1><span className="logo">🪝</span> Render Props <span className="vs">vs</span> Hooks</h1>
        <a className="ghbtn" href="https://github.com/dev48v/render-props-vs-hooks" target="_blank" rel="noopener">★ Star on GitHub</a>
      </header>
      <p className="sub">
        Before hooks, sharing <b>stateful logic</b> between components meant <b>render props</b> or <b>higher-order components</b> —
        both wrap your component in another component. <b>Custom hooks</b> do the same job by sharing a <i>function</i> instead of a
        wrapper. Move your mouse: all three below track it with the exact same logic.
      </p>

      <div className="grid3">
        <section className="card live"><h2>same logic, 3 ways</h2>
          <Dot pos={hookPos} label="hook · useMouse()" />
          <MouseTracker>{(pos) => <Dot pos={pos} label="render prop · <MouseTracker>" />}</MouseTracker>
          <DotWithMouse />
          <p className="note">Move the mouse anywhere. Identical behaviour — the difference is entirely in <b>how the logic is packaged and consumed</b>.</p>
        </section>

        <section className="card"><h2>hook — share a function</h2>
          <pre className="code"><span className="cmt">{`// define once`}</span>{`
function useMouse() {
  const [pos, setPos] = useState({x:0,y:0});
  useEffect(() => {
    const h = e => setPos({x:e.clientX, y:e.clientY});
    window.addEventListener("mousemove", h);
    return () => window.removeEventListener("mousemove", h);
  }, []);
  return pos;
}
`}<span className="cmt">{`// use anywhere — no wrapper`}</span>{`
function App() {
  const { x, y } = useMouse();
  return <p>{x}, {y}</p>;
}`}</pre>
        </section>

        <section className="card"><h2>render prop — share a component</h2>
          <pre className="code"><span className="cmt">{`// a component whose child is a function`}</span>{`
function MouseTracker({ children }) {
  const pos = useMouse();       `}<span className="cmt">{`// (or its own`}</span>{`
  return children(pos);         `}<span className="cmt">{`//  state+effect)`}</span>{`
}
`}<span className="cmt">{`// call it, get the value via the child fn`}</span>{`
<MouseTracker>
  {({ x, y }) => <p>{x}, {y}</p>}
</MouseTracker>
`}<span className="cmt">{`// HOC variant: withMouse(Cmp) injects a prop`}</span></pre>
        </section>
      </div>

      <section className="card wide">
        <h2>the reason hooks won: wrapper hell</h2>
        <div className="split">
          <div>
            <div className="badlabel">😵 render props / HOCs — a pyramid</div>
            <pre className="code bad">{`<MouseTracker>
  {mouse => (
    <WindowSize>
      {size => (
        <Toggle>
          {[on, tog] => (
            <Auth>
              {user => (
                // your actual UI, 5 levels deep
                <Dashboard ... />
              )}
            </Auth>
          )}
        </Toggle>
      )}
    </WindowSize>
  )}
</MouseTracker>`}</pre>
            <p className="note">Each shared concern adds a nesting level and a callback. The tree balloons; ordering and naming get awkward.</p>
          </div>
          <div>
            <div className="goodlabel">😌 hooks — flat</div>
            <pre className="code good">{`function Dashboard() {
  const mouse = useMouse();
  const size  = useWindowSize();
  const [on, toggle] = useToggle();
  const user  = useAuth();

  // your actual UI, no nesting
  return <Layout ... />;
}`}</pre>
            <p className="note">Every concern is one flat line. They compose without wrapping, and a hook can call other hooks. This is why hooks replaced both patterns for logic reuse.</p>
            <div className="livehooks">
              live, composed flat: <code>useToggle</code> → <button className={"tg" + (on ? " on" : "")} onClick={toggle}>{on ? "on" : "off"}</button> · <code>useWindowSize</code> → <span className="mono">{size.w}×{size.h}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="card wide">
        <h2>so are render props dead?</h2>
        <p className="use">
          For sharing <b>stateful logic</b> — yes, custom hooks win, and it's not close. But render props aren't gone; they're just
          used for a different job: <b>injecting what to render</b>. When a component owns behaviour but lets the caller decide the
          markup, a function-as-child (or a <code>renderItem</code>/<code>renderRow</code> prop) is still the clean tool — that's how
          virtualized lists, data tables, tooltips, and headless libraries expose their internals. Rule of thumb:{" "}
          <b>hooks for logic, render props for "you tell me what to render."</b> HOCs (<code>withX</code>) are mostly legacy now —
          reach for a hook first.
        </p>
      </section>

      <footer>
        Built by <a href="https://dev48v.infy.uk" target="_blank" rel="noopener">dev48v</a> · React 19 + TypeScript + Vite ·
        real hooks, render props &amp; a HOC ·{" "}
        <a href="https://github.com/dev48v/render-props-vs-hooks" target="_blank" rel="noopener">source</a>
      </footer>
    </div>
  );
}
