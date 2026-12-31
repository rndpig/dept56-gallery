# publish.sh full.sog phone.sog  -> public/village/, named by content so browsers can cache them for good
cd "$(dirname "$0")"; mkdir -p ../public/village; rm -f ../public/village/*.sog
f="full-$(md5sum "$1"|cut -c1-8).sog"; p="phone-$(md5sum "$2"|cut -c1-8).sog"; cp "$1" "../public/village/$f"; cp "$2" "../public/village/$p"
echo "{\"fullModel\":\"/village/$f\",\"phoneModel\":\"/village/$p\"}" | tee models.json
