q() { npx splat-transform -w "$@" 2>&1 | tail -1; }
q out/twin4.ply -H 0 -d 1290000 out/phone3.ply
q out/phone3.ply out/standin_phone.ply -H 0 -m out/village-phone.sog --sog-version 2
q out/twin4.ply -H 0 out/standin_full.ply -H 0 -m out/village-full.sog --sog-version 2
