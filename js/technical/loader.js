// Load files

for (file in modInfo.modFiles) {
    let script = document.createElement("script");
    script.setAttribute("src", "js/" + modInfo.modFiles[file]);
    // 必须用 IDL 属性赋值，不能用 setAttribute("async","false")：
    // async 是布尔属性，只要属性存在即为 true，"false" 只是字符串 → 实际变成异步、加载顺序随机。
    // async = false 让动态脚本按 modFiles 插入顺序执行，并延迟 window load（body onload 的 load() 才安全）。
    script.async = false;
    document.head.insertBefore(script, document.getElementById("temp"));
}

