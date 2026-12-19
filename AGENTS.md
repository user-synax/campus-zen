## Graphify

This repo is indexed in Graphify. For questions about code structure, callers, dependencies, or the impact of a change, use Graphify's MCP tools before grep or reading files one by one: query_graph for how something works, graphify_find for where a symbol is defined, graphify_callers for who calls it, graphify_impact for what a change could affect, review_status for Graphify's review of a pull request. Use grep for exact strings, such as error messages or config keys. If a Graphify tool fails or the repository isn't indexed, say so, then fall back to grep.

When docs or notes disagree with the code in the working tree, follow the code. Use Graphify to find callers and impact; the graph reflects the default branch and can lag behind branch work.
