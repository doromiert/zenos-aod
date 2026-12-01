import Clutter from 'gi://Clutter';
import GdkPixbuf from 'gi://GdkPixbuf';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
const delay=ms=>new Promise(resolve=>GLib.timeout_add_once(GLib.PRIORITY_DEFAULT,ms,resolve));

export async function run(setup,aod){
    aod.wake();
    const {OutlineEffect}=await import(Main.extensionManager.lookup(aod.uuid).dir.get_child('effect.js').get_uri());
    const backdrop=new St.Widget({width:global.stage.width,height:global.stage.height,
        layout_manager:new Clutter.FixedLayout(),style:'background-color:black;'});
    Main.layoutManager.addTopChrome(backdrop);
    const fixture=new St.Widget({x:60,y:60,width:880,height:480,layout_manager:new Clutter.FixedLayout()});
    const rect=(parent,x,y,width,height,color)=>{
        const actor=new St.Widget({x,y,width,height,style:`background-color:${color};`});
        parent.add_child(actor);return actor;
    };
    const panels=[['#f2f2f2','#111111'],['#202024','#eeeeee'],['#b8d2df','#111111'],['#786a90','#ffffff']];
    for(let i=0;i<panels.length;i++){
        const [surface,ink]=panels[i];
        const panel=rect(fixture,i%2*440,Math.floor(i/2)*240,440,240,surface);
        panel.layout_manager=new Clutter.FixedLayout();
        panel.add_child(new St.Label({x:36,y:24,text:'Downloading — 42%',style:`font-size:20px;color:${ink};`}));
        rect(panel,40,70,6,20,ink);
        rect(panel,40,120,240,16,'#67a7e8');
    }
    // A continuous-tone picture and a textured picture, independent of UI theme.
    const photo=rect(fixture,450,280,400,180,'black');
    photo.layout_manager=new Clutter.FixedLayout();
    for(let y=0;y<18;y++)for(let x=0;x<40;x++){
        const value=x<20?Math.round(40+x*9):40+(x*37+y*71+x*y*13)%190;
        rect(photo,x*10,y*10,10,10,`rgb(${value},${value},${value})`);
    }
    backdrop.add_child(fixture);
    try{
        await delay(80);await setup.capture('mixed-before.png');
        const effect=new OutlineEffect(0.3,false);
        fixture.add_effect(effect);effect.update(880,480,1);
        await delay(100);await setup.capture('mixed-aod.png');
        fixture.remove_effect(effect);
        const gray=new OutlineEffect(0.3,true);
        fixture.add_effect(gray);gray.update(880,480,1);
        await delay(100);await setup.capture('mixed-grayscale.png');
    }finally{fixture.destroy();}
    const rounded=new St.Widget({x:1040,y:60,width:400,height:320,
        layout_manager:new Clutter.FixedLayout(),style:'background-color:rgba(0,0,0,0.2);'});
    backdrop.add_child(rounded);
    const client=rect(rounded,24,24,352,272,'#ededed');
    client.set_style('background-color:#ededed;border-radius:24px;');
    client.layout_manager=new Clutter.FixedLayout();
    rect(client,40,70,6,20,'#111111');rect(client,40,120,240,16,'#67a7e8');
    const translucent=rect(backdrop,1460,60,400,320,'rgba(237,237,237,0.6)');
    translucent.layout_manager=new Clutter.FixedLayout();
    rect(translucent,40,70,6,20,'#111111');rect(translucent,40,120,240,16,'#67a7e8');
    try{
        await delay(80);await setup.capture('rounded-before.png');
        const effect=new OutlineEffect(0.3,false);
        rounded.add_effect(effect);rounded.set_clip(24,24,352,272);
        effect.update(400,320,1,[24,24,352,272]);
        const translucentEffect=new OutlineEffect(0.3,false);
        translucent.add_effect(translucentEffect);translucentEffect.update(400,320,1);
        await delay(100);await setup.capture('rounded-aod.png');
    }finally{rounded.destroy();translucent.destroy();backdrop.destroy();}
    const dense=await import(setup.dir.get_child('dense-text-test.js').get_uri());
    await dense.run(setup,OutlineEffect);
    const sourceFile=GLib.getenv('AOD_TEST_IMAGE');
    if(sourceFile){
        const pixbuf=GdkPixbuf.Pixbuf.new_from_file(sourceFile);
        const width=global.stage.width-80,height=Math.round(width*pixbuf.height/pixbuf.width);
        const image=St.TextureCache.get_default().load_file_async(Gio.File.new_for_path(sourceFile),width,height,1,1);
        image.set_position(40,40);image.set_size(width,height);
        Main.uiGroup.add_child(image);
        try{
            await delay(80);await setup.capture('content-before.png');
            aod.enter();
            const clone=new Clutter.Clone({source:image,x:40,y:40,width,height});
            const effect=new OutlineEffect(0.3,false);
            clone.add_effect(effect);aod._layer.add_child(clone);effect.update(width,height,1);
            aod._layer.add_child(new St.Widget({x:40,y:40,width,height,
                style:'border:1px solid rgba(255,255,255,0.3);border-radius:12px;'}));
            await delay(100);await setup.capture('content-aod.png');
        }finally{aod.wake();image.destroy();}
    }
}
