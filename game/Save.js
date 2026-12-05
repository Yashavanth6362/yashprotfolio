// Remembers cash and graphics quality between visits
const Save = {
  load() { try { const d = JSON.parse(localStorage.getItem('earthExplorer') || '{}'); if (d.cash !== undefined) P.cash = d.cash; if (d.q !== undefined) Game.q = d.q; if (d.s) Controls.sens = d.s; } catch (e) {} },
  save() { try { localStorage.setItem('earthExplorer', JSON.stringify({ cash:P.cash, q:Game.q, s:Controls.sens })); } catch (e) {} }
};
