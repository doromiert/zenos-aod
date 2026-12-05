import Cogl from 'gi://Cogl';
import GObject from 'gi://GObject';
import Shell from 'gi://Shell';
export const BlueOutputEffect = GObject.registerClass({GTypeName:'ZenOSAodBlueOutputEffect'},class BlueOutputEffect extends Shell.GLSLEffect {
    vfunc_build_pipeline() {
        this.add_glsl_snippet(Cogl.SnippetHook.FRAGMENT,'uniform float aod_blue_level;',
            'cogl_color_out.b *= aod_blue_level;',false);
    }
    setLevel(level) {
        this.set_uniform_float(this.get_uniform_location('aod_blue_level'),1,[level]);
        this.queue_repaint();
    }
});
export const OutlineEffect = GObject.registerClass({GTypeName:'ZenOSAodContentEffect'},class OutlineEffect extends Shell.GLSLEffect {
    _init(brightness,grayscale=false) {super._init();this._brightness=brightness;this._grayscale=grayscale;}
    vfunc_build_pipeline() {
        // A disc avoids sampling text repeatedly at one glyph/line spacing.
        const samples=Array.from({length:32},(_,i)=>{
            const angle=i*2.399963229728653,radius=Math.sqrt((i+0.5)/32);
            return `sample=aod_sample(p+aod_radius*vec2(${(Math.cos(angle)*radius).toFixed(7)},${(Math.sin(angle)*radius).toFixed(7)}));
                bin=int(clamp(dot(sample.rgb,vec3(0.2126,0.7152,0.0722))*16.0,0.0,15.0));
                vote=min(1.0,sample.a*2.0);
                histogram[bin]+=vec4(sample.rgb*vote,vote);
                coverage[bin]+=sample.a*vote;
                available+=vote;`;
        }).join('\n');
        this.add_glsl_snippet(Cogl.SnippetHook.FRAGMENT, `
            uniform float aod_brightness;
            uniform float aod_grayscale;
            uniform vec2 aod_radius;
            uniform vec4 aod_bounds;
            vec4 aod_sample(vec2 p) {
                vec4 texel=texture2D(cogl_sampler0,clamp(p,aod_bounds.xy,aod_bounds.zw));
                float valid=step(aod_bounds.x,p.x)*step(aod_bounds.y,p.y)*
                            step(p.x,aod_bounds.z)*step(p.y,aod_bounds.w);
                // Transparent rounded corners and compositor shadows are not black surfaces.
                return vec4(texel.rgb/max(texel.a,0.0001),valid*texel.a);
            }
            float aod_distance(vec3 a,vec3 b) {
                vec3 d=abs(a-b);
                return max(d.r,max(d.g,d.b));
            }
        `, `
            vec2 p=cogl_tex_coord_in[0].xy;
            vec4 source=texture2D(cogl_sampler0,p);
            float alpha=source.a;
            vec3 color=source.rgb/max(alpha,0.0001);
            vec4 histogram[16];
            float coverage[16];
            for(int i=0;i<16;i++){histogram[i]=vec4(0.0);coverage[i]=0.0;}
            vec4 sample;
            int bin;
            float vote;
            float available=0.0;
            ${samples}
            vec3 background=color;
            float support=0.0;
            float surfaceCoverage=1.0;
            for(int i=0;i<16;i++){
                vec4 cluster=histogram[i];
                float alphaSum=coverage[i];
                if(i>0){cluster+=histogram[i-1];alphaSum+=coverage[i-1];}
                if(i<15){cluster+=histogram[i+1];alphaSum+=coverage[i+1];}
                if(cluster.a>support){support=cluster.a;background=cluster.rgb/cluster.a;surfaceCoverage=alphaSum/cluster.a;}
            }
            float peak=max(color.r,max(color.g,color.b));
            float contrast=aod_distance(color,background);
            bool light=dot(background,vec3(0.2126,0.7152,0.0722))>0.5;
            vec3 delta=light?background-color:color-background;
            float reference=light?max(background.r,max(background.g,background.b)):
                1.0-min(background.r,min(background.g,background.b));
            // Preserve antialias coverage instead of turning every edge pixel into solid ink.
            float ink=clamp(max(delta.r,max(delta.g,delta.b))/max(reference,0.1),0.0,1.0);
            float chroma=peak-min(color.r,min(color.g,color.b));
            ink=max(ink,peak*smoothstep(0.04,0.20,chroma)*smoothstep(0.02,0.20,contrast));
            ink*=smoothstep(0.01,0.04,contrast)*smoothstep(0.25,0.55,support/max(available,0.0001));
            ink*=smoothstep(surfaceCoverage-0.05,surfaceCoverage,alpha);
            // Preserve the original hue; dark glyphs on light surfaces need light ink.
            vec3 hue=peak>0.04?color/peak:vec3(1.0);
            hue=mix(hue,vec3(dot(hue,vec3(0.2126,0.7152,0.0722))),aod_grayscale);
            cogl_color_out=vec4(hue*ink*aod_brightness*alpha,alpha);
        `,false);
    }
    update(width,height,scale=1,frame=[0,0,width,height]) {
        this.set_uniform_float(this.get_uniform_location('aod_brightness'),1,[this._brightness]);
        this.set_uniform_float(this.get_uniform_location('aod_grayscale'),1,[this._grayscale?1:0]);
        width=Math.max(1,width);height=Math.max(1,height);
        const halfPixel=0.5/scale;
        this.set_uniform_float(this.get_uniform_location('aod_radius'),2,[36/width,36/height]);
        this.set_uniform_float(this.get_uniform_location('aod_bounds'),4,
            [(frame[0]+halfPixel)/width,(frame[1]+halfPixel)/height,
                (frame[0]+frame[2]-halfPixel)/width,(frame[1]+frame[3]-halfPixel)/height]);
    }
});
