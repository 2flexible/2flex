---
'@2flexible/cli': patch
'@2flexible/registry': patch
---

Add the boiler SCADA template to the registry and the support of templates
in the command line. `npx 2flex add boiler-scada` writes the screen of the
boiler into the folder of the templates, the folder is read from the new
`templates` key of the `2flex.json` of the project.
