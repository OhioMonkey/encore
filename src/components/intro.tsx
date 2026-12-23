import "./intro.css";

const cap = "M375 385L325 356Q297 338 325 320L464 240Q480 231 496 240L635 320Q663 338 635 356L606 372";
const e = "M411 406L470 439Q480 445 490 439L578 389A105 105 0 1 0 571 482";
const colors = ["#ffb000", "#00e5ff", "#fff", "#d9be93"];

/** Confetti directions are worked out from the index, so every load renders the same HTML. */
const bits = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const reach = 0.75 + ((i * 7) % 5) * 0.12;
  const x = (Math.cos(angle) * reach).toFixed(2);
  const y = (Math.sin(angle) * reach * 0.7 + 0.15).toFixed(2);
  return `<i style="--x:${x};--y:${y};--r:${(i % 2 ? 1 : -1) * (200 + i * 25)}deg;--c:${colors[i % 4]}"></i>`;
}).join("");

const letters = [..."encore"].map((l, i) => `<span style="--i:${i}">${l}</span>`).join("");

/**
 * Runs in the browser before the first paint, without waiting for React.
 * Plays once per tab; add ?intro to the address to see it again.
 */
function play() {
  const root = document.querySelector<HTMLElement>(".intro");
  if (!root) return;
  let seen = false;
  try {
    seen = !!sessionStorage.getItem("encore-intro");
    sessionStorage.setItem("encore-intro", "1");
  } catch {
    // Storage can be blocked. The animation then just plays every time.
  }
  const replay = new URLSearchParams(location.search).has("intro");
  if ((seen && !replay) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.remove();
    return;
  }

  const skipOn = ["pointerdown", "keydown", "wheel", "touchmove"];
  let leaving = false;
  const finish = () => {
    skipOn.forEach((name) => removeEventListener(name, skip));
    root.remove();
  };
  const fade = (ms: number) => {
    root.style.animation = "none";
    root.animate({ opacity: [1, 0] }, { duration: ms, fill: "forwards" }).onfinish = finish;
  };
  function skip() {
    if (leaving) return;
    leaving = true;
    fade(160);
  }
  skipOn.forEach((name) => addEventListener(name, skip, { passive: true }));

  const fly = () => {
    if (leaving) return;
    leaving = true;
    const mark = root.querySelector(".intro-mark")!;
    const word = root.querySelector(".intro-word")!;
    const home = document.querySelector('header a[href="/"]');
    const homeMark = home?.querySelector("svg");
    const homeWord = home?.lastChild;
    if (!home || !homeMark || !homeWord || home.getBoundingClientRect().bottom < 0) {
      fade(300);
      return;
    }
    root.style.animation = "none";
    const range = document.createRange();
    range.selectNodeContents(homeWord);
    const timing: KeyframeAnimationOptions = {
      duration: 620,
      easing: "cubic-bezier(.7,0,.2,1)",
      fill: "forwards",
    };
    const move = (el: Element, to: DOMRect) => {
      const from = el.getBoundingClientRect();
      const scale = to.width / from.width;
      const x = to.left - from.left;
      const y = to.top + to.height / 2 - from.top - (from.height * scale) / 2;
      return el.animate({ transform: ["none", `translate(${x}px,${y}px) scale(${scale})`] }, timing);
    };
    // Keep the real logo hidden until the flying one lands exactly on it.
    const hidden = home.animate({ opacity: [0, 0] }, { duration: 5000 });
    root.querySelector(".intro-tag")!.animate({ opacity: [1, 0] }, { duration: 180, fill: "forwards" });
    root
      .querySelector(".intro-bg")!
      .animate({ opacity: [1, 0] }, { ...timing, delay: 200, duration: 420, easing: "ease-in" });
    move(word, range.getBoundingClientRect());
    move(mark, homeMark.getBoundingClientRect()).onfinish = () => {
      hidden.cancel();
      finish();
    };
  };
  root.querySelector(".intro-tag")!.addEventListener("animationend", () => setTimeout(fly, 300));
}

const html = `<div class="intro" aria-hidden="true">
<div class="intro-bg"></div><div class="intro-bits">${bits}</div>
<svg class="intro-mark" viewBox="296 218 368 332"><path class="intro-cap" d="${cap}"/><g class="intro-e"><path class="intro-line" pathLength="100" d="${e}"/><path class="intro-tip" pathLength="100" d="${e}"/></g></svg>
<div class="intro-word">${letters}</div>
<div class="intro-tag">SCHOLARSHIPS &amp; COMPETITIONS</div>
</div>`;

/** The logo builds itself, then flies into its place in the header. */
export function Intro() {
  return (
    <div
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: `${html}<script>(${play.toString()})()</script>` }}
    />
  );
}
