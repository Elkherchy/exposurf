# GreenSkill — Salvia Développement

[Fiche du défi](https://www.nuitdelinfo.com/defis/01a21f23-42c9-7c60-89c8-11ec0c8b6ee4)

## Ce qui est demandé

Un ou plusieurs skills d’IA (au format des skills Claude : un dossier de fichiers) qui, pendant le développement ou la maintenance, détectent et corrigent les structures de code qui consomment trop de ressources (mémoire, CPU, entrées-sorties), par exemple des appels répétés à un service web dans une boucle. Le skill doit agir sur le code du sujet national. Critères de jugement non publiés.

## Ce qu’ExpoSurf livrera

Un skill `greenskill-analyser` qui repère dans ce code les requêtes MongoDB dans une boucle, les appels réseau répétés, les rendus qui rechargent tout, les polices et images trop lourdes, et propose la correction ; avec le rapport de son passage sur ExpoSurf et les corrections appliquées.

## Livré

- Le skill : [`.claude/skills/greenskill-analyser/`](../../.claude/skills/greenskill-analyser/SKILL.md).
- Le rapport : [`rapport.md`](rapport.md). Pages publiques de 937 Ko à 542 Ko au premier chargement (−42 %), statistiques par spot jusqu’à 55 fois plus rapides à grande échelle.
