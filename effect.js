import Cogl from 'gi://Cogl';
import GObject from 'gi://GObject';
import Shell from 'gi://Shell';
export const OutlineEffect = GObject.registerClass({GTypeName:'ZenOSAodContentEffect'},class OutlineEffect extends Shell.GLSLEffect {
    _init(brightness,grayscale=false) {super._init();this._brightness=brightness;this._grayscale=grayscale;}
    vfunc_build_pipeline() {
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
            vec4 neighbors[8];
            neighbors[0]=aod_sample(p+aod_radius*vec2(-1.0,-1.0));
            neighbors[1]=aod_sample(p+aod_radius*vec2( 0.0,-1.0));
            neighbors[2]=aod_sample(p+aod_radius*vec2( 1.0,-1.0));
            neighbors[3]=aod_sample(p+aod_radius*vec2(-1.0, 0.0));
            neighbors[4]=aod_sample(p+aod_radius*vec2( 1.0, 0.0));
            neighbors[5]=aod_sample(p+aod_radius*vec2(-1.0, 1.0));
            neighbors[6]=aod_sample(p+aod_radius*vec2( 0.0, 1.0));
            neighbors[7]=aod_sample(p+aod_radius*vec2( 1.0, 1.0));
            // Repeated nearby surface colors identify the local background in mixed UIs.
            vec3 background=color;
            float support=0.0;
            float surfaceCoverage=1.0;
            float available=0.0;
            for(int i=0;i<8;i++)available+=neighbors[i].a;
            for(int i=0;i<8;i++){
                float count=0.0;
                float coverage=0.0;
                vec3 sum=vec3(0.0);
                for(int j=0;j<8;j++){
                    float match=(1.0-smoothstep(0.03,0.08,aod_distance(neighbors[i].rgb,neighbors[j].rgb)))*neighbors[j].a;
                    count+=match;sum+=neighbors[j].rgb*match;coverage+=neighbors[j].a*match;
                }
                if(neighbors[i].a>0.0&&count>support){support=count;background=sum/count;surfaceCoverage=coverage/count;}
            }
            // Flat panels disappear; textured regions have little background agreement.
            float ink=smoothstep(0.04,0.30,aod_distance(color,background))*smoothstep(3.0,6.0,support*8.0/max(available,0.0001));
            ink*=smoothstep(surfaceCoverage-0.05,surfaceCoverage,alpha);
            float peak=max(color.r,max(color.g,color.b));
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
        this.set_uniform_float(this.get_uniform_location('aod_radius'),2,[12/width,12/height]);
        this.set_uniform_float(this.get_uniform_location('aod_bounds'),4,
            [(frame[0]+halfPixel)/width,(frame[1]+halfPixel)/height,
                (frame[0]+frame[2]-halfPixel)/width,(frame[1]+frame[3]-halfPixel)/height]);
    }
});
