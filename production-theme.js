/* Approved application palette. No account data, persistence or transport. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FMZTheme=api;})(typeof window==='undefined'?globalThis:window,()=>{
 'use strict';
 // Fjord house style (16-12-2026): same palette as www.fitmetzorge.com. Every text pair meets WCAG AA (tested).
 // Legacy key names (gold*) stay so existing selectors keep working; their values are now fjord tones.
 const brand=Object.freeze({fjord:'#30566a','fjord-deep':'#23414f',mist:'#c9dae1',snow:'#f7f8f6'});
 const dark=Object.freeze({...brand,gold:'#c9dae1','gold-highlight':'#e1ecf0','gold-edge':'#9db8c3',background:'#13232b',surface:'#1a2f39','surface-raised':'#23414f',text:'#f7f8f6',muted:'#bccdd4',border:'#2f5162','control-border':'#8da1aa',accent:'#c9dae1',primary:'#c9dae1','primary-ink':'#1c2e37',success:'#9bd7b0',warning:'#e3c590',error:'#ffb0a7',focus:'#c9dae1',ink:'#0e1a20',veil:'#0b151a99','logo-dark':'#23414f',paper:'#ffffff','paper-ink':'#111111',header:'#23414f','header-ink':'#f7f8f6'});
 const light=Object.freeze({...dark,background:'#f7f8f6',surface:'#ffffff','surface-raised':'#eef3f5',text:'#1c2e37',muted:'#4e626c',border:'#d6e0e4','control-border':'#6b7f88',accent:'#30566a',primary:'#30566a','primary-ink':'#ffffff',gold:'#30566a','gold-highlight':'#30566a','gold-edge':'#23414f',success:'#14643a',warning:'#714a00',error:'#a32620',focus:'#30566a',ink:'#1c2e37',veil:'#1c2e3766',header:'#30566a','header-ink':'#ffffff'});
 const valid=value=>value==='dark'||value==='light';
 const choose=(preference,systemDark)=>valid(preference)?preference:systemDark?'dark':'light';
 function tokens(value){if(!valid(value))throw Error('Ongeldig testthema.');return value==='light'?light:dark;}
 function css(value){return Object.entries(tokens(value)).map(([key,v])=>'--fmz-'+key+':'+v).join(';');}
 function apply(element,value){for(const[key,v]of Object.entries(tokens(value)))element.style.setProperty('--fmz-'+key,v);element.dataset.fmzTheme=value;element.style.colorScheme=value;}
 return Object.freeze({valid,choose,tokens,css,apply,palettes:Object.freeze({dark,light})});
});
