# The skills

The procedures of the repository are written as skills, they are read on
demand by the agent that matches the task. The rules that hold every change
are in [AGENTS.md](../AGENTS.md).

## The skills of the repository

| Skill               | What it does                                   |
| ------------------- | ---------------------------------------------- |
| `add-shape`         | Adds a block or a shape to the library         |
| `add-mixin`         | Adds a mixin to the library                    |
| `write-docs`        | Writes a page of the documentation             |
| `add-example`       | Adds an example to the examples of the library |
| `registry-block`    | Adds a block to the registry                   |
| `release-changeset` | Writes a changeset and walks through a release |

## The layout of a skill

```text
skills/add-shape/
├── SKILL.md          the instructions of the procedure
├── block-anatomy.md  a topic of the procedure, read it when it is needed
├── testing.md        a topic of the procedure
├── rules/
│   └── naming.md     the wrong and the right way, with the code of both
├── scripts/
│   └── check-block.mjs  the checker of the procedure
└── evals/
    ├── evals.json    the evals of the skill
    └── triggers.json the queries that trigger the skill
```

The `SKILL.md` holds the steps of the procedure, the validation loop and the
gotchas. The topics that are only needed for a part of it live next to it,
and the conventions of the repository live in the `rules` folder, where every
rule is written as a pair of the wrong way and the right way.

## The checkers of the skills

Every skill holds a checker that reports the steps of its procedure that are
not done. The checker exits with a failure while a step is missing, so it is
the gate of the workflow.

```bash
node skills/add-shape/scripts/check-block.mjs TriangleBlock
node skills/add-mixin/scripts/check-mixin.mjs ShadowBlock
node skills/write-docs/scripts/check-doc-page.mjs viewport
node skills/add-example/scripts/check-example.mjs 2flex/05-interaction/hover
node skills/registry-block/scripts/check-registry-item.mjs switch
node skills/release-changeset/scripts/check-changeset.mjs @2flexible/2flex
```

## The evals of the skills

The `evals` folder of a skill holds two files.

`evals.json` holds the evals of the skill, every eval is a task with the
output that is expected and the points that are checked.

```json
{
    "skill_name": "add-shape",
    "evals": [
        {
            "id": 1,
            "prompt": "Add a triangle shape to 2flex.",
            "expected_output": "A new TriangleBlock, exported by the package.",
            "files": [],
            "expectations": ["The class is named TriangleBlock"]
        }
    ]
}
```

`triggers.json` holds the queries that trigger the skill and the queries that
do not. The queries of the `validation` split are held back while the
description of the skill is written, they show whether the description works
on a text that was not used to write it.

```json
{
    "skill_name": "add-shape",
    "queries": [
        {
            "query": "add a triangle shape to 2flex",
            "should_trigger": true,
            "split": "train"
        }
    ]
}
```

## The clients of the skills

The `skills` folder is registered in `opencode.json`, so opencode reads the
skills of the repository. Another client reads the same folder, the path of
the folder is the only thing it needs.

```json
{
    "$schema": "https://opencode.ai/config.json",
    "instructions": ["AGENTS.md"],
    "skills": {
        "paths": ["skills"]
    }
}
```

## Writing a skill

A skill is a folder with a `SKILL.md` in it. The frontmatter holds the name
of the skill, which matches the name of the folder, and the description,
which tells the agent when the skill is used.

```markdown
---
name: add-shape
description: >-
  Adds a new block or shape to the 2flex library in packages/2flex. Use when
  the task is to create a new block or a new element for the canvas.
metadata:
  author: 2flex
  version: "1.0"
---
```

The name is lowercase and holds hyphens, the description is written for the
agent that reads it, so it names what the skill does and when it is used.
