---
aliases:
  - :TS:Type:NotIdentified
---
# `:TS:Type:NotIdentified` Node

-> represents a type that either cannot be represented by the other [[Node - TS Type|:TS:Type]] node types or that could not be parsed at all
- e.g. the type of a class, interface, enum or type alias declared inside a function or block, or of a class expression, as such declarations are not represented in the graph (see [[Node - TS Type Declared|:TS:Type:Declared]])

## Properties

| Name         | Description                                            |
| ------------ | ------------------------------------------------------ |
| `identifier` | string representation of the type, or an error message |
