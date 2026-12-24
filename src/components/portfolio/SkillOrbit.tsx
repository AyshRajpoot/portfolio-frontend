import { useState } from "react";
import type { SitePayload } from "@/lib/types";
import "./skills.css";

export function SkillOrbit({ skills, animate }: { skills: SitePayload["skills"]; animate: boolean }) {
  const [selected, select] = useState<string>();
  const current = skills.find(s => s.id === selected) ?? skills[0];
  if (!current) return null;

  const all = current.tags.map(tag => tag.label.trim()).filter(Boolean);
  // Keep additional admin entries readable without crowding the orbit.
  const labels = all.slice(0, 8);
  const extra = all.slice(8);

  return (
    <div className="orbit-shell" data-animate={animate}><div className="skill-explorer">
      <div className="skill-tabs" role="tablist" aria-label="Technical skills" aria-orientation="vertical">
        {skills.map((group, index) => (
          <button key={group.id} type="button" role="tab" id={"skill-tab-" + group.id}
            aria-selected={current.id === group.id} aria-controls="skill-panel"
            tabIndex={current.id === group.id ? 0 : -1}
            onClick={() => select(group.id)}
            onKeyDown={event => {
              const next = ({ArrowUp:index-1, ArrowLeft:index-1, ArrowDown:index+1, ArrowRight:index+1,
                Home:0, End:skills.length-1} as Record<string,number>)[event.key];
              if (next == null) return;
              event.preventDefault();
              const target = skills[(next + skills.length) % skills.length];
              select(target.id);
              document.getElementById("skill-tab-" + target.id)?.focus();
            }}>
            {group.title}
          </button>
        ))}
      </div>
      <div className="skill-stage" role="tabpanel" id="skill-panel" aria-labelledby={"skill-tab-" + current.id}>
        <div className="skill-core">{current.title}</div>
        <ul className="skill-ring" data-dense={labels.length > 6} key={current.id}>
          {labels.map((name, i) => {
            const angle = 2 * Math.PI * i / labels.length + .14;
            return <li key={i} style={{left:(50 + Math.cos(angle)*50)+"%",top:(50 + Math.sin(angle)*50)+"%"}}>
              <span title={name}>{name}</span>
            </li>;
          })}
        </ul>
      </div>
    </div>
    {extra.length > 0 && <ul className="skill-extra">{extra.map((label,i) => <li key={i}>{label}</li>)}</ul>}
    </div>
  );
}
