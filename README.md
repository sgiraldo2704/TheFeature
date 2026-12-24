# TheFeature

Plugin de Claude Code: entra un requerimiento, sale un proyecto probado, revisado y documentado.

## Requisitos
Claude Code, el plugin `codex` (openai/codex-plugin-cc), Git y Node.

## Instalar

```powershell
claude plugin marketplace add "$HOME\Documents\TheFeature"
```

```powershell
claude plugin install thefeature@thefeature
```

## Usar
En una sesión nueva: `/thefeature:nuevo-proyecto <tu requerimiento>`

Para cambiar un proyecto ya creado: `/thefeature:iterar-proyecto <cambio>`

El flujo está en [docs/FLUJO.md](docs/FLUJO.md).
