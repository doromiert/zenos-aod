import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
const delay=ms=>new Promise(resolve=>GLib.timeout_add_once(GLib.PRIORITY_DEFAULT,ms,resolve));
export async function run(setup,Effect){
    const root=new St.Widget({width:global.stage.width,height:global.stage.height,
        layout_manager:new Clutter.FixedLayout(),style:'background-color:black;'});
    const fixture=new St.Widget({x:60,y:60,width:1280,height:620,layout_manager:new Clutter.FixedLayout()});
    root.add_child(fixture);Main.layoutManager.addTopChrome(root);
    for(let i=0;i<2;i++){
        const panel=new St.Widget({x:i*640,width:640,height:620,layout_manager:new Clutter.FixedLayout(),
            style:`background-color:${i?'#e8e8e8':'#202020'};`});
        fixture.add_child(panel);
        panel.add_child(new St.Label({x:30,y:30,text:'Brightness · 2026',style:`font-size:44px;font-weight:bold;color:${i?'#111111':'#eeeeee'};`}));
        for(let row=0;row<14;row++)panel.add_child(new St.Label({x:30,y:110+row*32,
            text:row%2?'Reading text: minimum, ffi, [] {}, 0123456789':'High-frequency detail — żółć / naïve / ++',
            style:`font-size:${row%2?16:19}px;color:${i?'#111111':'#eeeeee'};`}));
    }
    try{
        await delay(80);await setup.capture('dense-before.png');
        const effect=new Effect(0.3,false);fixture.add_effect(effect);effect.update(1280,620,1);
        await delay(100);await setup.capture('dense-aod.png');
    }finally{root.destroy();}
}
