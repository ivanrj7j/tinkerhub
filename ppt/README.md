# Ward Coordination presentation

- `ward-coordination.pdf` — 13 landscape, 16:9 slides ready to display full-screen and screen record.
- `ward-coordination.tex` — editable LaTeX source. It uses the standard `article` class and locally available `xcolor`, `tikz`, and Latin Modern packages; Beamer is not required.

Open the PDF in a viewer's presentation or full-screen mode and advance one page at a time. Slide 13 transitions to the live feature demonstration.

To rebuild from the repository root with MiKTeX or another LaTeX distribution:

```powershell
pdflatex -interaction=nonstopmode -halt-on-error -output-directory=ppt ppt/ward-coordination.tex
```

The content follows the [12-phase plan](../knowledgebase/development-plan/12-phase-plan/README.md) and [demo runbook](../knowledgebase/development-plan/12-phase-plan/demo-runbook.md). It describes implemented prototype flows; the live Supabase setup and full multi-role demo remain subject to the owner's manual verification. Use fictional data only.
