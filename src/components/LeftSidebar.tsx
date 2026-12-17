import React from 'react';
import {
  Activity,
  AudioWaveform,
  BookOpen,
  BookText,
  Download,
  Flame,
  GitBranch,
  Network,
  Scale,
  Settings,
  ShieldCheck,
  Sparkles,
  Trees,
} from 'lucide-react';
import { NavSection } from '../types/sephiroth';

interface LeftSidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  ledgerCount: number;
  pardesCount: number;
  customSigilCount: number;
}

interface NavGroup {
  heading: string;
  items: Array<{
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }>;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  activeSection,
  onSelectSection,
  ledgerCount,
  pardesCount,
  customSigilCount,
}) => {
  const groups: NavGroup[] = [
    {
      heading: 'ASCENSION',
      items: [
        { id: 'arbre-vivant', label: 'Arbre Vivant', icon: Trees },
        { id: 'diagnostic-thermique', label: 'Diagnostic Thermique', icon: Activity },
        { id: 'sentiers-22', label: 'Les 22 Sentiers', icon: GitBranch },
        { id: 'miroir-kliphoth', label: 'Miroir des Kliphoth (Tikkoun)', icon: Flame },
        { id: 'journal-pardes', label: 'Journal PaRDeS (4 niveaux)', icon: BookText, badge: pardesCount },
      ],
    },
    {
      heading: 'ANALYSE',
      items: [
        { id: 'graphe-score', label: 'Graphe & Score', icon: Network },
        { id: 'equilibre-piliers', label: 'Équilibre des 3 Piliers', icon: Scale },
        { id: 'bibliotheque', label: 'Bibliothèque Kabbalistique', icon: BookOpen },
      ],
    },
    {
      heading: 'SYSTÈME',
      items: [
        { id: 'studio-sigils', label: 'Studio Sigils Matrix', icon: Sparkles, badge: customSigilCount > 0 ? customSigilCount : undefined },
        { id: 'frequences-somatique', label: 'Fréquences & Somatique', icon: AudioWaveform },
        { id: 'registre-sha256', label: 'Registre SHA-256 & SQLite', icon: ShieldCheck, badge: ledgerCount },
        { id: 'parametres', label: 'Paramètres & Export', icon: Settings },
      ],
    },
  ];

  return (
    <aside
      aria-label="Navigation principale"
      className="relative z-10 w-56 xl:w-60 shrink-0 h-full overflow-y-auto border-r border-[#39FF14]/25 cockpit-glass-soft px-2.5 py-3 flex flex-col justify-between"
    >
      <nav className="space-y-4">
        {groups.map((group) => (
          <div key={group.heading}>
            <div className="px-2 pb-1.5 text-[10px] font-bold tracking-[0.2em] text-[#D48A3B] uppercase">
              {group.heading}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  activeSection === item.id ||
                  (activeSection === 'arbre-vivant' && item.id === 'arbre-vivant');
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectSection(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-medium transition-all ${
                        isActive
                          ? 'border border-[#D48A3B]/85 bg-gradient-to-r from-[#D48A3B]/20 via-[#D48A3B]/10 to-transparent text-[#FFD700] shadow-[0_0_12px_rgba(212,138,59,0.22)]'
                          : 'border border-transparent text-[#e2b969]/90 hover:text-[#FFD700] hover:bg-white/[0.04]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-[#FFD700]' : 'text-[#D48A3B]'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {typeof item.badge === 'number' && (
                        <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#39FF14]/15 text-[#39FF14] font-mono text-[10px] tabular-nums">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom quick Obsidian Export utility shortcut inside Système */}
      <div className="mt-4 pt-3 border-t border-zinc-800/80">
        <button
          type="button"
          onClick={() => onSelectSection('parametres')}
          className="w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-[#39FF14]/35 bg-[#041207]/90 hover:border-[#39FF14] text-[11px] font-medium text-[#39FF14] transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Utilitaire Export Obsidian</span>
        </button>
      </div>
    </aside>
  );
};
