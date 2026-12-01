var layoutInfo = {
	startTab: "none",
	startNavTab: "tree-tab",
	showTree: true,

	// 留空 = 用 TREE_LAYERS（按各层 displayRow / position 自动排）。固定排布时在这里写二维数组。
	treeLayout: ""
}


// 树页签（依赖 layoutInfo；必须留在 modFiles 里，且必须最后加载）
addLayer("tree-tab", {
	tabFormat: [["tree", function () { return (layoutInfo.treeLayout ? layoutInfo.treeLayout : TREE_LAYERS) }]],
	previousTab: "",
	leftTab: true,
})
