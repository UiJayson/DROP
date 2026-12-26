/** Ports UiJayson/website-portfolio glass-os liquid glass onto DROP surfaces. */
const STYLE_ID = 'drop-liquid-glass';

const CSS = `
.drop-liquid-glass{
  position:relative;
  isolation:isolate;
  background:transparent !important;
  border-color:transparent !important;
  box-shadow:0 0 0 1px rgba(22,22,26,.13),0 1px 2px rgba(18,18,22,.05),0 10px 24px -14px rgba(18,18,22,.22);
  --mx:50%;
  --my:0%;
  --glow:0;
}
.drop-liquid-glass::before{
  content:"";
  position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:0;
  background-color:rgba(236,237,240,.62);
  background-image:
    radial-gradient(180px circle at var(--mx) var(--my),rgba(255,255,255,calc(var(--glow) * .42)),transparent 70%),
    linear-gradient(180deg,rgba(255,255,255,.55),transparent 42%);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.98),
    inset 1px 0 0 rgba(255,255,255,.62),
    inset -1px 0 0 rgba(255,255,255,.34),
    inset 0 -1px 0 rgba(22,22,26,.10);
  -webkit-backdrop-filter:blur(18px) saturate(1.6) brightness(1.03);
  backdrop-filter:blur(18px) saturate(1.6) brightness(1.03);
}
.drop-liquid-glass::after{
  content:"";
  position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:1;padding:1px;
  background:
    radial-gradient(160px circle at var(--mx) var(--my),rgba(255,255,255,calc(var(--glow) * .75)),transparent 70%),
    linear-gradient(to bottom right,rgba(255,255,255,1),rgba(255,255,255,.55) 34%,rgba(255,255,255,.55) 66%,rgba(255,255,255,.9));
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
  -webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
  mask-composite:exclude;
}
.drop-liquid-glass > *{position:relative;z-index:2}
[data-drop-theme="dark"] .drop-liquid-glass{
  box-shadow:0 0 0 1px rgba(255,255,255,.10),0 1px 2px rgba(0,0,0,.22),0 12px 28px -14px rgba(0,0,0,.55);
}
[data-drop-theme="dark"] .drop-liquid-glass::before{
  background-color:rgba(24,24,30,.72);
  background-image:
    radial-gradient(180px circle at var(--mx) var(--my),rgba(255,255,255,calc(var(--glow) * .10)),transparent 70%),
    linear-gradient(180deg,rgba(255,255,255,.07),transparent 45%);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.16),
    inset 0 0 0 1px rgba(255,255,255,.06);
}
[data-drop-theme="dark"] .drop-liquid-glass::after{
  background:
    radial-gradient(160px circle at var(--mx) var(--my),rgba(255,255,255,calc(var(--glow) * .20)),transparent 70%),
    linear-gradient(to bottom right,rgba(255,255,255,.20),rgba(255,255,255,.05) 45%,rgba(255,255,255,.12));
}
[data-drop-theme="warm"] .drop-liquid-glass::before{
  background-color:rgba(248,244,237,.70);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.92),
    inset 1px 0 0 rgba(255,255,255,.55),
    inset 0 -1px 0 rgba(28,25,23,.08);
}
.drop-sliding-pill{
  -webkit-backdrop-filter:blur(14px) saturate(1.5);
  backdrop-filter:blur(14px) saturate(1.5);
}
@media (hover:hover) and (pointer:fine){
  .drop-liquid-glass:hover{--glow:1}
}
@media (prefers-reduced-motion:reduce){
  .drop-liquid-glass{transition:none}
}
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
  .drop-liquid-glass::before{
    background:linear-gradient(158deg,#f4f4f5,#e6e7ea);
    -webkit-backdrop-filter:none;
    backdrop-filter:none;
  }
}
@media (prefers-reduced-transparency:reduce){
  .drop-liquid-glass::before{
    background:linear-gradient(158deg,#f6f6f7,#e8e9ec);
    -webkit-backdrop-filter:none;
    backdrop-filter:none;
  }
}
`;

export function ensureLiquidGlassStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.appendChild(style);
}
