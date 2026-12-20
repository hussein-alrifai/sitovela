import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { buttonClass } from "../src/components/ui";
const css = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf-8");
function palette(theme:"light"|"dark") {
  const block = css.match(new RegExp(`\\[data-theme="${theme}"\\] \\{([^}]+)\\}`))?.[1] ?? "";
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[\da-fA-F]{6})\s*;/g)].map(match=>[match[1],match[2]]));
}
function luminance(hex:string) {
  const [r,g,b] = [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));
  return .2126*r + .7152*g + .0722*b;
}
function contrast(a:string,b:string) {
  const [max,min]=[luminance(a),luminance(b)].sort((a,b)=>b-a);return (max+.05)/(min+.05);
}
describe("design system",()=>{
  for (const theme of ["light","dark"] as const) {
    it(`${theme}: normal text and status pairs meet 4.5:1 contrast`,()=>{
      const values=palette(theme);
      for(const [text,background] of [
        ["text","bg"],["text","surface"],["text-muted","bg"],["text-muted","surface"],["text-muted","surface-alt"],
        ["on-primary","primary"],["on-primary","primary-hover"],["accent","bg"],["accent","surface"],["accent","accent-soft"],
        ["success","success-bg"],["warning","warning-bg"],["danger","danger-bg"],["info","info-bg"]
      ]) {
        expect(contrast(values[text],values[background]),`${theme}: ${text}/${background}`).toBeGreaterThanOrEqual(4.5);
      }
    });
    it(`${theme}: focus and input borders meet 3:1 contrast`,()=>{
      const values=palette(theme);
      for(const foreground of ["border-strong","focus"]) for(const background of ["bg","surface"]) {
        expect(contrast(values[foreground],values[background]),`${theme}: ${foreground}/${background}`).toBeGreaterThanOrEqual(3);
      }
    });
  }
  it("uses predictable variant and size classes",()=>{
    expect(buttonClass("secondary","lg","sample")).toBe("button button-secondary button-lg sample");
  });
});
