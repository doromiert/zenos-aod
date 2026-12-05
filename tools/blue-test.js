import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
const delay=ms=>new Promise(resolve=>GLib.timeout_add_once(GLib.PRIORITY_DEFAULT,ms,resolve));
export async function run(setup,aod){
    aod.wake();
    const {BlueOutputEffect}=await import(Main.extensionManager.lookup(aod.uuid).dir.get_child('effect.js').get_uri());
    const fixture=new St.Widget({width:global.stage.width,height:global.stage.height,
        layout_manager:new Clutter.FixedLayout(),style:'background-color:black;'});
    Main.layoutManager.addTopChrome(fixture);
    for(const [i,color] of ['white','#ff0000','#00ff00','#0000ff','#7fa1c8','rgba(100,160,240,0.5)'].entries())
        fixture.add_child(new St.Widget({x:40+i*140,y:40,width:120,height:160,style:`background-color:${color};`}));
    try{
        await delay(80);await setup.capture('blue-original.png');
        const effect=new BlueOutputEffect();fixture.add_effect(effect);
        for(const [level,name] of [[1,'blue-neutral.png'],[0.25,'blue-dim.png'],[0,'blue-disabled.png']]){
            effect.setLevel(level);await delay(80);await setup.capture(name);
        }
        fixture.remove_effect(effect);await delay(80);await setup.capture('blue-restored.png');
    }finally{fixture.destroy();}
}
