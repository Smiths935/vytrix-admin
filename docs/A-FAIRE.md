# À faire — back-office

_Dernière mise à jour : 2026-12-30._

`vytrix-admin` est le **nouveau** back-office. `vytrix-backoffice` est l'ancien et n'est pas à
modifier.

## Outillage : ce qui a été corrigé, et ce qui reste

`bun` n'est installé nulle part, alors que le hook `pre-push` et deux scripts l'appelaient : aucun
push n'était possible depuis cette machine. Tout est passé à **pnpm**, seul verrou suivi
(`pnpm-lock.yaml`). Le README amont documente encore `bun` — l'en-tête le signale.

Reste à décider : **292 des 302 fichiers ne sont jamais passés par `oxfmt`**. Le script `format`
était un no-op (les motifs entre apostrophes n'étaient pas transmis sous Windows), donc seul
`lint-staged` formatait, fichier par fichier. `format:check` échoue donc pour une vraie raison.

Deux options, aucune urgente :
- laisser le hook `pre-commit` continuer à formater au fil des modifications — le dépôt se met en
  conformité tout seul, sans commit illisible ;
- ou lancer `pnpm run format` une fois et commiter 292 fichiers, impossibles à relire et en conflit
  avec tout travail en cours.

## Lint : 112 avertissements

0 erreur depuis la correction du 30 décembre, mais 112 avertissements subsistent, surtout
`react(no-unstable-nested-components)` et `react(exhaustive-effect-dependencies)`. Beaucoup
viennent du starter shadcn d'origine (`src/components/ui/**`, `src/components/data-table/**`).

À noter : trois erreurs corrigées l'ont été par une **suppression oxlint** documentée à côté de la
ligne, pas par une réécriture — les motifs concernés (`compose-refs`, `infobar`) sont délibérés et
portaient déjà des suppressions biome et eslint. Ne pas les « corriger » sans raison.

`React.FormEvent` a été remplacé par `React.SubmitEvent` sur sept gestionnaires : les types React 19
déprécient le premier. Aucun n'utilisait `currentTarget`, donc le comportement est inchangé.

## Suivi du contrat API

Le client est régénéré depuis `openapi/vytrix-api.yaml` (`pnpm run api:gen`). Vérifier après chaque
changement de contrat côté `vytrix-api` — le dernier suivi date du commit `6eef4d8` de l'API.
