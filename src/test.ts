fetch('https://iptv-org.github.io/iptv/index.m3u').then(r=>r.text()).then(t=>console.log(t.substring(0, 500)))
