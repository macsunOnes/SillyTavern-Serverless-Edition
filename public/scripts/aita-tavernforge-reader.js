/* H5 Reader eb7eb175c4cc5410af7c565f68f5ae033a3398f4 · sync-studio-h5.mjs */
(()=>{var HL=Object.create;var Ec=Object.defineProperty;var NL=Object.getOwnPropertyDescriptor;var _L=Object.getOwnPropertyNames;var FL=Object.getPrototypeOf,GL=Object.prototype.hasOwnProperty;var Ja=(e,a)=>()=>{try{return a||e((a={exports:{}}).exports,a),a.exports}catch(t){throw a=0,t}};var PL=(e,a,t,l)=>{if(a&&typeof a=="object"||typeof a=="function")for(let u of _L(a))!GL.call(e,u)&&u!==t&&Ec(e,u,{get:()=>a[u],enumerable:!(l=NL(a,u))||l.enumerable});return e};var Y=(e,a,t)=>(t=e!=null?HL(FL(e)):{},PL(a||!e||!e.__esModule?Ec(t,"default",{value:e,enumerable:!0}):t,e));var jc=Ja(U=>{"use strict";var ni=Symbol.for("react.transitional.element"),VL=Symbol.for("react.portal"),XL=Symbol.for("react.fragment"),YL=Symbol.for("react.strict_mode"),jL=Symbol.for("react.profiler"),ZL=Symbol.for("react.consumer"),QL=Symbol.for("react.context"),KL=Symbol.for("react.forward_ref"),JL=Symbol.for("react.suspense"),WL=Symbol.for("react.memo"),Nc=Symbol.for("react.lazy"),$L=Symbol.for("react.activity"),e0=Symbol.for("react.view_transition"),zc=Symbol.iterator;function a0(e){return e===null||typeof e!="object"?null:(e=zc&&e[zc]||e["@@iterator"],typeof e=="function"?e:null)}var _c={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},Fc=Object.assign,Gc={};function xu(e,a,t){this.props=e,this.context=a,this.refs=Gc,this.updater=t||_c}xu.prototype.isReactComponent={};xu.prototype.setState=function(e,a){if(typeof e!="object"&&typeof e!="function"&&e!=null)throw Error("takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,e,a,"setState")};xu.prototype.forceUpdate=function(e){this.updater.enqueueForceUpdate(this,e,"forceUpdate")};function Pc(){}Pc.prototype=xu.prototype;function fi(e,a,t){this.props=e,this.context=a,this.refs=Gc,this.updater=t||_c}var ri=fi.prototype=new Pc;ri.constructor=fi;Fc(ri,xu.prototype);ri.isPureReactComponent=!0;var qc=Array.isArray;function oi(){}var de={H:null,A:null,T:null,S:null},Vc=Object.prototype.hasOwnProperty;function ii(e,a,t){var l=t.ref;return{$$typeof:ni,type:e,key:a,ref:l!==void 0?l:null,props:t}}function t0(e,a){return ii(e.type,a,e.props)}function di(e){return typeof e=="object"&&e!==null&&e.$$typeof===ni}function l0(e){var a={"=":"=0",":":"=2"};return"$"+e.replace(/[=:]/g,function(t){return a[t]})}var Uc=/\/+/g;function ui(e,a){return typeof e=="object"&&e!==null&&e.key!=null?l0(""+e.key):a.toString(36)}function u0(e){switch(e.status){case"fulfilled":return e.value;case"rejected":throw e.reason;default:switch(typeof e.status=="string"?e.then(oi,oi):(e.status="pending",e.then(function(a){e.status==="pending"&&(e.status="fulfilled",e.value=a)},function(a){e.status==="pending"&&(e.status="rejected",e.reason=a)})),e.status){case"fulfilled":return e.value;case"rejected":throw e.reason}}throw e}function hu(e,a,t,l,u){var o=typeof e;(o==="undefined"||o==="boolean")&&(e=null);var n=!1;if(e===null)n=!0;else switch(o){case"bigint":case"string":case"number":n=!0;break;case"object":switch(e.$$typeof){case ni:case VL:n=!0;break;case Nc:return n=e._init,hu(n(e._payload),a,t,l,u)}}if(n)return u=u(e),n=l===""?"."+ui(e,0):l,qc(u)?(t="",n!=null&&(t=n.replace(Uc,"$&/")+"/"),hu(u,a,t,"",function(i){return i})):u!=null&&(di(u)&&(u=t0(u,t+(u.key==null||e&&e.key===u.key?"":(""+u.key).replace(Uc,"$&/")+"/")+n)),a.push(u)),1;n=0;var f=l===""?".":l+":";if(qc(e))for(var r=0;r<e.length;r++)l=e[r],o=f+ui(l,r),n+=hu(l,a,t,o,u);else if(r=a0(e),typeof r=="function")for(e=r.call(e),r=0;!(l=e.next()).done;)l=l.value,o=f+ui(l,r++),n+=hu(l,a,t,o,u);else if(o==="object"){if(typeof e.then=="function")return hu(u0(e),a,t,l,u);throw a=String(e),Error("Objects are not valid as a React child (found: "+(a==="[object Object]"?"object with keys {"+Object.keys(e).join(", ")+"}":a)+"). If you meant to render a collection of children, use an array instead.")}return n}function lf(e,a,t){if(e==null)return e;var l=[],u=0;return hu(e,l,"","",function(o){return a.call(t,o,u++)}),l}function o0(e){if(e._status===-1){var a=e._result,t=a();t.then(function(l){(e._status===0||e._status===-1)&&(e._status=1,e._result=l,t.status===void 0&&(t.status="fulfilled",t.value=l))},function(l){(e._status===0||e._status===-1)&&(e._status=2,e._result=l,t.status===void 0&&(t.status="rejected",t.reason=l))}),e._status===-1&&(e._status=0,e._result=t)}if(e._status===1)return e._result.default;throw e._result}var Hc=typeof reportError=="function"?reportError:function(e){if(typeof window=="object"&&typeof window.ErrorEvent=="function"){var a=new window.ErrorEvent("error",{bubbles:!0,cancelable:!0,message:typeof e=="object"&&e!==null&&typeof e.message=="string"?String(e.message):String(e),error:e});if(!window.dispatchEvent(a))return}else if(typeof process=="object"&&typeof process.emit=="function"){process.emit("uncaughtException",e);return}console.error(e)};function Xc(e){var a=de.T,t={};t.types=a!==null?a.types:null,de.T=t;try{var l=e(),u=de.S;u!==null&&u(t,l),typeof l=="object"&&l!==null&&typeof l.then=="function"&&l.then(oi,Hc)}catch(o){Hc(o)}finally{a!==null&&t.types!==null&&(a.types=t.types),de.T=a}}function Yc(e){var a=de.T;if(a!==null){var t=a.types;t===null?a.types=[e]:t.indexOf(e)===-1&&t.push(e)}else Xc(Yc.bind(null,e))}var n0={map:lf,forEach:function(e,a,t){lf(e,function(){a.apply(this,arguments)},t)},count:function(e){var a=0;return lf(e,function(){a++}),a},toArray:function(e){return lf(e,function(a){return a})||[]},only:function(e){if(!di(e))throw Error("React.Children.only expected to receive a single React element child.");return e}};U.Activity=$L;U.Children=n0;U.Component=xu;U.Fragment=XL;U.Profiler=jL;U.PureComponent=fi;U.StrictMode=YL;U.Suspense=JL;U.ViewTransition=e0;U.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE=de;U.__COMPILER_RUNTIME={__proto__:null,c:function(e){return de.H.useMemoCache(e)}};U.addTransitionType=Yc;U.cache=function(e){return function(){return e.apply(null,arguments)}};U.cacheSignal=function(){return null};U.cloneElement=function(e,a,t){if(e==null)throw Error("The argument must be a React element, but you passed "+e+".");var l=Fc({},e.props),u=e.key;if(a!=null)for(o in a.key!==void 0&&(u=""+a.key),a)!Vc.call(a,o)||o==="key"||o==="__self"||o==="__source"||o==="ref"&&a.ref===void 0||(l[o]=a[o]);var o=arguments.length-2;if(o===1)l.children=t;else if(1<o){for(var n=Array(o),f=0;f<o;f++)n[f]=arguments[f+2];l.children=n}return ii(e.type,u,l)};U.createContext=function(e){return e={$$typeof:QL,_currentValue:e,_currentValue2:e,_threadCount:0,Provider:null,Consumer:null},e.Provider=e,e.Consumer={$$typeof:ZL,_context:e},e};U.createElement=function(e,a,t){var l,u={},o=null;if(a!=null)for(l in a.key!==void 0&&(o=""+a.key),a)Vc.call(a,l)&&l!=="key"&&l!=="__self"&&l!=="__source"&&(u[l]=a[l]);var n=arguments.length-2;if(n===1)u.children=t;else if(1<n){for(var f=Array(n),r=0;r<n;r++)f[r]=arguments[r+2];u.children=f}if(e&&e.defaultProps)for(l in n=e.defaultProps,n)u[l]===void 0&&(u[l]=n[l]);return ii(e,o,u)};U.createRef=function(){return{current:null}};U.forwardRef=function(e){return{$$typeof:KL,render:e}};U.isValidElement=di;U.lazy=function(e){return{$$typeof:Nc,_payload:{_status:-1,_result:e},_init:o0}};U.memo=function(e,a){return{$$typeof:WL,type:e,compare:a===void 0?null:a}};U.startTransition=Xc;U.unstable_useCacheRefresh=function(){return de.H.useCacheRefresh()};U.use=function(e){return de.H.use(e)};U.useActionState=function(e,a,t){return de.H.useActionState(e,a,t)};U.useCallback=function(e,a){return de.H.useCallback(e,a)};U.useContext=function(e){return de.H.useContext(e)};U.useDebugValue=function(){};U.useDeferredValue=function(e,a){return de.H.useDeferredValue(e,a)};U.useEffect=function(e,a){return de.H.useEffect(e,a)};U.useEffectEvent=function(e){return de.H.useEffectEvent(e)};U.useId=function(){return de.H.useId()};U.useImperativeHandle=function(e,a,t){return de.H.useImperativeHandle(e,a,t)};U.useInsertionEffect=function(e,a){return de.H.useInsertionEffect(e,a)};U.useLayoutEffect=function(e,a){return de.H.useLayoutEffect(e,a)};U.useMemo=function(e,a){return de.H.useMemo(e,a)};U.useOptimistic=function(e,a){return de.H.useOptimistic(e,a)};U.useReducer=function(e,a,t){return de.H.useReducer(e,a,t)};U.useRef=function(e){return de.H.useRef(e)};U.useState=function(e){return de.H.useState(e)};U.useSyncExternalStore=function(e,a,t){return de.H.useSyncExternalStore(e,a,t)};U.useTransition=function(){return de.H.useTransition()};U.version="19.3.1"});var pa=Ja((uC,Zc)=>{"use strict";Zc.exports=jc()});var up=Ja(me=>{"use strict";function mi(e,a){var t=e.length;e.push(a);e:for(;0<t;){var l=t-1>>>1,u=e[l];if(0<uf(u,a))e[l]=a,e[t]=u,t=l;else break e}}function Wa(e){return e.length===0?null:e[0]}function nf(e){if(e.length===0)return null;var a=e[0],t=e.pop();if(t!==a){e[0]=t;e:for(var l=0,u=e.length,o=u>>>1;l<o;){var n=2*(l+1)-1,f=e[n],r=n+1,i=e[r];if(0>uf(f,t))r<u&&0>uf(i,f)?(e[l]=i,e[r]=t,l=r):(e[l]=f,e[n]=t,l=n);else if(r<u&&0>uf(i,t))e[l]=i,e[r]=t,l=r;else break e}}return a}function uf(e,a){var t=e.sortIndex-a.sortIndex;return t!==0?t:e.id-a.id}me.unstable_now=void 0;typeof performance=="object"&&typeof performance.now=="function"?(Qc=performance,me.unstable_now=function(){return Qc.now()}):(si=Date,Kc=si.now(),me.unstable_now=function(){return si.now()-Kc});var Qc,si,Kc,vt=[],Gt=[],f0=1,Ta=null,je=3,gi=!1,Ao=!1,To=!1,hi=!1,$c=typeof setTimeout=="function"?setTimeout:null,ep=typeof clearTimeout=="function"?clearTimeout:null,Jc=typeof setImmediate<"u"?setImmediate:null;function of(e){for(var a=Wa(Gt);a!==null;){if(a.callback===null)nf(Gt);else if(a.startTime<=e)nf(Gt),a.sortIndex=a.expirationTime,mi(vt,a);else break;a=Wa(Gt)}}function xi(e){if(To=!1,of(e),!Ao)if(Wa(vt)!==null)Ao=!0,vu||(vu=!0,Lu());else{var a=Wa(Gt);a!==null&&Li(xi,a.startTime-e)}}var vu=!1,ko=-1,ap=5,tp=-1;function lp(){return hi?!0:!(me.unstable_now()-tp<ap)}function ci(){if(hi=!1,vu){var e=me.unstable_now();tp=e;var a=!0;try{e:{Ao=!1,To&&(To=!1,ep(ko),ko=-1),gi=!0;var t=je;try{a:{for(of(e),Ta=Wa(vt);Ta!==null&&!(Ta.expirationTime>e&&lp());){var l=Ta.callback;if(typeof l=="function"){Ta.callback=null,je=Ta.priorityLevel;var u=l(Ta.expirationTime<=e);if(e=me.unstable_now(),typeof u=="function"){Ta.callback=u,of(e),a=!0;break a}Ta===Wa(vt)&&nf(vt),of(e)}else nf(vt);Ta=Wa(vt)}if(Ta!==null)a=!0;else{var o=Wa(Gt);o!==null&&Li(xi,o.startTime-e),a=!1}}break e}finally{Ta=null,je=t,gi=!1}a=void 0}}finally{a?Lu():vu=!1}}}var Lu;typeof Jc=="function"?Lu=function(){Jc(ci)}:typeof MessageChannel<"u"?(pi=new MessageChannel,Wc=pi.port2,pi.port1.onmessage=ci,Lu=function(){Wc.postMessage(null)}):Lu=function(){$c(ci,0)};var pi,Wc;function Li(e,a){ko=$c(function(){e(me.unstable_now())},a)}me.unstable_IdlePriority=5;me.unstable_ImmediatePriority=1;me.unstable_LowPriority=4;me.unstable_NormalPriority=3;me.unstable_Profiling=null;me.unstable_UserBlockingPriority=2;me.unstable_cancelCallback=function(e){e.callback=null};me.unstable_forceFrameRate=function(e){0>e||125<e?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):ap=0<e?Math.floor(1e3/e):5};me.unstable_getCurrentPriorityLevel=function(){return je};me.unstable_next=function(e){switch(je){case 1:case 2:case 3:var a=3;break;default:a=je}var t=je;je=a;try{return e()}finally{je=t}};me.unstable_requestPaint=function(){hi=!0};me.unstable_runWithPriority=function(e,a){switch(e){case 1:case 2:case 3:case 4:case 5:break;default:e=3}var t=je;je=e;try{return a()}finally{je=t}};me.unstable_scheduleCallback=function(e,a,t){var l=me.unstable_now();switch(typeof t=="object"&&t!==null?(t=t.delay,t=typeof t=="number"&&0<t?l+t:l):t=l,e){case 1:var u=-1;break;case 2:u=250;break;case 5:u=1073741823;break;case 4:u=1e4;break;default:u=5e3}return u=t+u,e={id:f0++,callback:a,priorityLevel:e,startTime:t,expirationTime:u,sortIndex:-1},t>l?(e.sortIndex=t,mi(Gt,e),Wa(vt)===null&&e===Wa(Gt)&&(To?(ep(ko),ko=-1):To=!0,Li(xi,t-l))):(e.sortIndex=u,mi(vt,e),Ao||gi||(Ao=!0,vu||(vu=!0,Lu()))),e};me.unstable_shouldYield=lp;me.unstable_wrapCallback=function(e){var a=je;return function(){var t=je;je=a;try{return e.apply(this,arguments)}finally{je=t}}}});var np=Ja((nC,op)=>{"use strict";op.exports=up()});var ip=Ja(Ze=>{"use strict";var r0=pa();function rp(e){var a="https://react.dev/errors/"+e;if(1<arguments.length){a+="?args[]="+encodeURIComponent(arguments[1]);for(var t=2;t<arguments.length;t++)a+="&args[]="+encodeURIComponent(arguments[t])}return"Minified React error #"+e+"; visit "+a+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}function Pt(){}var $e={d:{f:Pt,r:function(){throw Error(rp(522))},D:Pt,C:Pt,L:Pt,m:Pt,X:Pt,S:Pt,M:Pt},p:0,findDOMNode:null},i0=Symbol.for("react.portal"),d0=Symbol.for("react.recoverable"),fp=Symbol.for("react.optimistic_key");function s0(e,a,t){var l=3<arguments.length&&arguments[3]!==void 0?arguments[3]:null;return{$$typeof:i0,key:l==null?null:l===fp?fp:""+l,children:e,containerInfo:a,implementation:t}}var Mo=r0.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;function ff(e,a){if(e==="font")return"";if(typeof a=="string")return a==="use-credentials"?a:""}Ze.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE=$e;Ze.browser=function(e){return{$$typeof:d0,_reason:e}};Ze.createPortal=function(e,a){var t=2<arguments.length&&arguments[2]!==void 0?arguments[2]:null;if(!a||a.nodeType!==1&&a.nodeType!==9&&a.nodeType!==11)throw Error(rp(299));return s0(e,a,null,t)};Ze.flushSync=function(e){var a=Mo.T,t=$e.p;try{if(Mo.T=null,$e.p=2,e)return e()}finally{Mo.T=a,$e.p=t,$e.d.f()}};Ze.preconnect=function(e,a){typeof e=="string"&&(a?(a=a.crossOrigin,a=typeof a=="string"?a==="use-credentials"?a:"":void 0):a=null,$e.d.C(e,a))};Ze.prefetchDNS=function(e){typeof e=="string"&&$e.d.D(e)};Ze.preinit=function(e,a){if(typeof e=="string"&&a&&typeof a.as=="string"){var t=a.as,l=ff(t,a.crossOrigin),u=typeof a.integrity=="string"?a.integrity:void 0,o=typeof a.fetchPriority=="string"?a.fetchPriority:void 0;t==="style"?$e.d.S(e,typeof a.precedence=="string"?a.precedence:void 0,{crossOrigin:l,integrity:u,fetchPriority:o}):t==="script"&&$e.d.X(e,{crossOrigin:l,integrity:u,fetchPriority:o,nonce:typeof a.nonce=="string"?a.nonce:void 0})}};Ze.preinitModule=function(e,a){if(typeof e=="string")if(typeof a=="object"&&a!==null){if(a.as==null||a.as==="script"){var t=ff(a.as,a.crossOrigin);$e.d.M(e,{crossOrigin:t,integrity:typeof a.integrity=="string"?a.integrity:void 0,nonce:typeof a.nonce=="string"?a.nonce:void 0,fetchPriority:typeof a.fetchPriority=="string"?a.fetchPriority:void 0})}}else a==null&&$e.d.M(e)};Ze.preload=function(e,a){if(typeof e=="string"&&typeof a=="object"&&a!==null&&typeof a.as=="string"){var t=a.as,l=ff(t,a.crossOrigin);$e.d.L(e,t,{crossOrigin:l,integrity:typeof a.integrity=="string"?a.integrity:void 0,nonce:typeof a.nonce=="string"?a.nonce:void 0,type:typeof a.type=="string"?a.type:void 0,fetchPriority:typeof a.fetchPriority=="string"?a.fetchPriority:void 0,referrerPolicy:typeof a.referrerPolicy=="string"?a.referrerPolicy:void 0,imageSrcSet:typeof a.imageSrcSet=="string"?a.imageSrcSet:void 0,imageSizes:typeof a.imageSizes=="string"?a.imageSizes:void 0,media:typeof a.media=="string"?a.media:void 0})}};Ze.preloadModule=function(e,a){if(typeof e=="string")if(a){var t=ff(a.as,a.crossOrigin);$e.d.m(e,{as:typeof a.as=="string"&&a.as!=="script"?a.as:void 0,crossOrigin:t,integrity:typeof a.integrity=="string"?a.integrity:void 0,nonce:typeof a.nonce=="string"?a.nonce:void 0,fetchPriority:typeof a.fetchPriority=="string"?a.fetchPriority:void 0})}else $e.d.m(e)};Ze.requestFormReset=function(e){$e.d.r(e)};Ze.unstable_batchedUpdates=function(e,a){return e(a)};Ze.useFormState=function(e,a,t){return Mo.H.useFormState(e,a,t)};Ze.useFormStatus=function(){return Mo.H.useHostTransitionStatus()};Ze.version="19.3.1"});var cp=Ja((rC,sp)=>{"use strict";function dp(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(dp)}catch(e){console.error(e)}}dp(),sp.exports=ip()});var Wx=Ja(Pr=>{"use strict";var De=np(),Jm=pa(),c0=cp();function y(e){var a="https://react.dev/errors/"+e;if(1<arguments.length){a+="?args[]="+encodeURIComponent(arguments[1]);for(var t=2;t<arguments.length;t++)a+="&args[]="+encodeURIComponent(arguments[t])}return"Minified React error #"+e+"; visit "+a+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}function Wm(e){return!(!e||e.nodeType!==1&&e.nodeType!==9&&e.nodeType!==11)}function xn(e){for(var a=e,t=a;t&&!t.alternate;)a=t,(a.flags&4098)!==0&&(e=a.return),t=a.return;for(;a.return;)a=a.return;return a.tag===3?e:null}function $m(e){if(e.tag===13){var a=e.memoizedState;if(a===null&&(e=e.alternate,e!==null&&(a=e.memoizedState)),a!==null)return a.dehydrated}return null}function eg(e){if(e.tag===31){var a=e.memoizedState;if(a===null&&(e=e.alternate,e!==null&&(a=e.memoizedState)),a!==null)return a.dehydrated}return null}function pp(e){if(xn(e)!==e)throw Error(y(188))}function p0(e){var a=e.alternate;if(!a){if(a=xn(e),a===null)throw Error(y(188));return a!==e?null:e}for(var t=e,l=a;;){var u=t.return;if(u===null)break;var o=u.alternate;if(o===null){if(l=u.return,l!==null){t=l;continue}break}if(u.child===o.child){for(o=u.child;o;){if(o===t)return pp(u),e;if(o===l)return pp(u),a;o=o.sibling}throw Error(y(188))}if(t.return!==l.return)t=u,l=o;else{for(var n=!1,f=u.child;f;){if(f===t){n=!0,t=u,l=o;break}if(f===l){n=!0,l=u,t=o;break}f=f.sibling}if(!n){for(f=o.child;f;){if(f===t){n=!0,t=o,l=u;break}if(f===l){n=!0,l=o,t=u;break}f=f.sibling}if(!n)throw Error(y(189))}}if(t.alternate!==l)throw Error(y(190))}if(t.tag!==3)throw Error(y(188));return t.stateNode.current===t?e:a}function ag(e){var a=e.tag;if(a===5||a===26||a===27||a===6)return e;for(e=e.child;e!==null;){if(a=ag(e),a!==null)return a;e=e.sibling}return null}function da(e,a,t,l,u,o){for(;e!==null;){if((e.tag===5||e.tag===27||e.tag===6)&&t(e,l,u,o)||(e.tag!==22||e.memoizedState===null)&&(a||e.tag!==5&&e.tag!==27)&&da(e.child,a,t,l,u,o))return!0;e=e.sibling}return!1}function Wl(e){for(e=e.return;e!==null;){if(e.tag===3||e.tag===5||e.tag===27)return e;e=e.return}return null}function mp(e){var a=!1;for(e=e.return;e!==null&&(e.tag===4&&(a=!0),!(e.tag===3||e.tag===5||e.tag===27));)e=e.return;return a}function tg(e){var a=[null,null],t=Wl(e);return t===null||lg(a,e,t.child,{foundSelf:!1}),a}function lg(e,a,t,l){for(;t!==null;){if(t===a)l.foundSelf=!0;else if(t.tag===5||t.tag===27||t.tag===6){if(l.foundSelf)return e[1]=t,!0;e[0]=t}else if((t.tag!==22||t.memoizedState===null)&&lg(e,a,t.child,l))return!0;t=t.sibling}return!1}function Me(e){switch(e.tag){case 5:case 27:case 6:return e.stateNode;case 3:return e.stateNode.containerInfo;default:throw Error(y(559))}}var Au=null,Ki=null;function m0(e,a,t){return e===t?!0:e===a?(Au=e,!0):!1}function g0(e,a,t){return e===t?(Ki=e,!1):e===a?(Ki!==null&&(Au=e),!0):!1}function gp(e){if(e===null)return null;do e=e===null?null:e.return;while(e&&e.tag!==5&&e.tag!==27&&e.tag!==3);return e||null}function Ji(e,a,t){for(var l=0,u=e;u;u=t(u))l++;u=0;for(var o=a;o;o=t(o))u++;for(;0<l-u;)e=t(e),l--;for(;0<u-l;)a=t(a),u--;for(;l--;){if(e===a||a!==null&&e===a.alternate)return e;e=t(e),a=t(a)}return null}var fe=Object.assign,h0=Symbol.for("react.element"),rf=Symbol.for("react.transitional.element"),qo=Symbol.for("react.portal"),Tu=Symbol.for("react.fragment"),ug=Symbol.for("react.strict_mode"),Wi=Symbol.for("react.profiler"),og=Symbol.for("react.consumer"),ut=Symbol.for("react.context"),fs=Symbol.for("react.forward_ref"),$i=Symbol.for("react.suspense"),ed=Symbol.for("react.suspense_list"),rs=Symbol.for("react.memo"),jt=Symbol.for("react.lazy"),ad=Symbol.for("react.activity"),x0=Symbol.for("react.legacy_hidden"),L0=Symbol.for("react.memo_cache_sentinel"),td=Symbol.for("react.view_transition"),v0=Symbol.for("react.recoverable"),hp=Symbol.iterator;function Do(e){return e===null||typeof e!="object"?null:(e=hp&&e[hp]||e["@@iterator"],typeof e=="function"?e:null)}var y0=Symbol.for("react.client.reference");function ld(e){if(e==null)return null;if(typeof e=="function")return e.$$typeof===y0?null:e.displayName||e.name||null;if(typeof e=="string")return e;switch(e){case Tu:return"Fragment";case Wi:return"Profiler";case ug:return"StrictMode";case $i:return"Suspense";case ed:return"SuspenseList";case ad:return"Activity";case td:return"ViewTransition"}if(typeof e=="object")switch(e.$$typeof){case qo:return"Portal";case ut:return e.displayName||"Context";case og:return(e._context.displayName||"Context")+".Consumer";case fs:var a=e.render;return e=e.displayName,e||(e=a.displayName||a.name||"",e=e!==""?"ForwardRef("+e+")":"ForwardRef"),e;case rs:return a=e.displayName||null,a!==null?a:ld(e.type)||"Memo";case jt:a=e._payload,e=e._init;try{return ld(e(a))}catch{}}return null}var Uo=Array.isArray,z=Jm.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,J=c0.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,Nl={pending:!1,data:null,method:null,action:null},ud=[],ku=-1;function st(e){return{current:e}}function Ge(e){0>ku||(e.current=ud[ku],ud[ku]=null,ku--)}function pe(e,a){ku++,ud[ku]=e.current,e.current=a}var rt=st(null),en=st(null),tl=st(null),Qf=st(null);function Kf(e,a){switch(pe(tl,a),pe(en,e),pe(rt,null),a.nodeType){case 9:case 11:e=(e=a.documentElement)&&(e=e.namespaceURI)?Dm(e):0;break;default:if(e=a.tagName,a=a.namespaceURI)a=Dm(a),e=Tx(a,e);else switch(e){case"svg":e=1;break;case"math":e=2;break;default:e=0}}Ge(rt),pe(rt,e)}function Zu(){Ge(rt),Ge(en),Ge(tl)}function od(e){var a=e.memoizedState;a!==null&&(uo._currentValue=a.memoizedState,pe(Qf,e)),a=rt.current;var t=Tx(a,e.type);a!==t&&(pe(en,e),pe(rt,t))}function Jf(e){en.current===e&&(Ge(rt),Ge(en)),Qf.current===e&&(Ge(Qf),uo._currentValue=Nl)}var vi,xp;function Xt(e){if(vi===void 0)try{throw Error()}catch(t){var a=t.stack.trim().match(/\n( *(at )?)/);vi=a&&a[1]||"",xp=-1<t.stack.indexOf(`
    at`)?" (<anonymous>)":-1<t.stack.indexOf("@")?"@unknown:0:0":""}return`
`+vi+e+xp}var yi=!1;function Ci(e,a){if(!e||yi)return"";yi=!0;var t=Error.prepareStackTrace;Error.prepareStackTrace=void 0;try{var l={DetermineComponentFrameRoot:function(){try{if(a){var h=function(){throw Error()};if(Object.defineProperty(h.prototype,"props",{set:function(){throw Error()}}),typeof Reflect=="object"&&Reflect.construct){try{Reflect.construct(h,[])}catch(v){var s=v}Reflect.construct(e,[],h)}else{try{h.call()}catch(v){s=v}h=!1;try{var c=Object.getOwnPropertyDescriptor(e.prototype,"props");Object.defineProperty(e.prototype,"props",{configurable:!0,set:function(){throw Error()}}),h=!0,new e}finally{h&&(c!==void 0?Object.defineProperty(e.prototype,"props",c):delete e.prototype.props)}}}else{try{throw Error()}catch(v){s=v}(h=e())&&typeof h.catch=="function"&&h.catch(function(){})}}catch(v){if(v&&s&&typeof v.stack=="string")return[v.stack,s.stack]}return[null,null]}};l.DetermineComponentFrameRoot.displayName="DetermineComponentFrameRoot";var u=Object.getOwnPropertyDescriptor(l.DetermineComponentFrameRoot,"name");u&&u.configurable&&Object.defineProperty(l.DetermineComponentFrameRoot,"name",{value:"DetermineComponentFrameRoot"});var o=l.DetermineComponentFrameRoot(),n=o[0],f=o[1];if(n&&f){var r=n.split(`
`),i=f.split(`
`);for(u=l=0;l<r.length&&!r[l].includes("DetermineComponentFrameRoot");)l++;for(;u<i.length&&!i[u].includes("DetermineComponentFrameRoot");)u++;if(l===r.length||u===i.length)for(l=r.length-1,u=i.length-1;1<=l&&0<=u&&r[l]!==i[u];)u--;for(;1<=l&&0<=u;l--,u--)if(r[l]!==i[u]){if(l!==1||u!==1)do if(l--,u--,0>u||r[l]!==i[u]){var p=`
`+r[l].replace(" at new "," at ");return e.displayName&&p.includes("<anonymous>")&&(p=p.replace("<anonymous>",e.displayName)),p}while(1<=l&&0<=u);break}}}finally{yi=!1,Error.prepareStackTrace=t}return(t=e?e.displayName||e.name:"")?Xt(t):""}function C0(e,a){switch(e.tag){case 26:case 27:case 5:return Xt(e.type);case 16:return Xt("Lazy");case 13:return e.child!==a&&a!==null?Xt("Suspense Fallback"):Xt("Suspense");case 19:return Xt("SuspenseList");case 0:case 15:return Ci(e.type,!1);case 11:return Ci(e.type.render,!1);case 1:return Ci(e.type,!0);case 31:return Xt("Activity");case 30:return Xt("ViewTransition");default:return""}}function Lp(e){try{var a="",t=null;do a+=C0(e,t),t=e,e=e.return;while(e);return a}catch(l){return`
Error generating stack: `+l.message+`
`+l.stack}}var nd=Object.prototype.hasOwnProperty,is=De.unstable_scheduleCallback,Si=De.unstable_cancelCallback,S0=De.unstable_shouldYield,b0=De.unstable_requestPaint,va=De.unstable_now,I0=De.unstable_getCurrentPriorityLevel,ng=De.unstable_ImmediatePriority,fg=De.unstable_UserBlockingPriority,Wf=De.unstable_NormalPriority,w0=De.unstable_LowPriority,rg=De.unstable_IdlePriority,A0=De.log,T0=De.unstable_setDisableYieldValue,Ln=null,ya=null;function Kt(e){if(typeof A0=="function"&&T0(e),ya&&typeof ya.setStrictMode=="function")try{ya.setStrictMode(Ln,e)}catch{}}var Ca=Math.clz32?Math.clz32:D0,k0=Math.log,M0=Math.LN2;function D0(e){return e>>>=0,e===0?32:31-(k0(e)/M0|0)|0}var df=256,sf=262144,cf=4194304;function El(e){var a=e&42;if(a!==0)return a;switch(e&-e){case 1:return 1;case 2:return 2;case 4:return 4;case 8:return 8;case 16:return 16;case 32:return 32;case 64:return 64;case 128:return 128;case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:return e&-e;case 262144:case 524288:case 1048576:case 2097152:return e&3932160;case 4194304:case 8388608:case 16777216:case 33554432:return e&62914560;case 67108864:return 67108864;case 134217728:return 134217728;case 268435456:return 268435456;case 536870912:return 536870912;case 1073741824:return 0;default:return e}}function Ir(e,a,t){var l=e.pendingLanes;if(l===0)return 0;var u=0,o=e.suspendedLanes,n=e.pingedLanes;e=e.warmLanes;var f=l&134217727;return f!==0?(l=f&~o,l!==0?u=El(l):(n&=f,n!==0?u=El(n):t||(t=f&~e,t!==0&&(u=El(t))))):(f=l&~o,f!==0?u=El(f):n!==0?u=El(n):t||(t=l&~e,t!==0&&(u=El(t)))),u===0?0:a!==0&&a!==u&&(a&o)===0&&(o=u&-u,t=a&-a,o>=t||o===32&&(t&4194048)!==0)?a:u}function vn(e,a){return(e.pendingLanes&~(e.suspendedLanes&~e.pingedLanes)&a)===0}function ig(e,a){(a&8)!==0&&(a|=a&32);var t=e.entangledLanes;if(t!==0)for(e=e.entanglements,t&=a;0<t;){var l=31-Ca(t),u=1<<l;a|=e[l],t&=~u}return a}function B0(e,a){switch(e){case 1:case 2:case 4:case 8:case 64:return a+250;case 16:case 32:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return a+5e3;case 4194304:case 8388608:case 16777216:case 33554432:return-1;case 67108864:case 134217728:case 268435456:case 536870912:case 1073741824:return-1;default:return-1}}function dg(){var e=cf;return cf<<=1,(cf&62914560)===0&&(cf=4194304),e}function bi(e){for(var a=[],t=0;31>t;t++)a.push(e);return a}function yn(e,a){e.pendingLanes|=a,a!==268435456&&(e.suspendedLanes=0,e.pingedLanes=0,e.warmLanes=0)}function R0(e,a,t,l,u,o){var n=e.pendingLanes;e.pendingLanes=t,e.suspendedLanes=0,e.pingedLanes=0,e.warmLanes=0,e.expiredLanes&=t,e.entangledLanes&=t,e.errorRecoveryDisabledLanes&=t,e.shellSuspendCounter=0;var f=e.entanglements,r=e.expirationTimes,i=e.hiddenUpdates;for(t=n&~t;0<t;){var p=31-Ca(t),h=1<<p;f[p]=0,r[p]=-1;var s=i[p];if(s!==null)for(i[p]=null,p=0;p<s.length;p++){var c=s[p];c!==null&&(c.lane&=-536870913)}t&=~h}l!==0&&sg(e,l,0),o!==0&&u===0&&e.tag!==0&&(e.suspendedLanes|=o&~(n&~a))}function sg(e,a,t){e.pendingLanes|=a,e.suspendedLanes&=~a;var l=31-Ca(a);e.entangledLanes|=a,e.entanglements[l]=e.entanglements[l]|1073741824|t&261930}function cg(e,a){var t=e.entangledLanes|=a;for(e=e.entanglements;t;){var l=31-Ca(t),u=1<<l;u&a|e[l]&a&&(e[l]|=a),t&=~u}}function pg(e,a){var t=a&-a;return t=(t&42)!==0?1:ds(t),(t&(e.suspendedLanes|a))!==0?0:t}function ds(e){switch(e){case 2:e=1;break;case 8:e=4;break;case 32:e=16;break;case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:case 4194304:case 8388608:case 16777216:case 33554432:e=128;break;case 268435456:e=134217728;break;default:e=0}return e}function ss(e){return e&=-e,2<e?8<e?(e&134217727)!==0?32:268435456:8:2}function mg(){var e=J.p;return e!==0?e:(e=window.event,e===void 0?32:Qx(e.type))}function vp(e,a){var t=J.p;try{return J.p=e,a()}finally{J.p=t}}var Rt=Math.random().toString(36).slice(2),_e="__reactFiber$"+Rt,sa="__reactProps$"+Rt,fo="__reactContainer$"+Rt,yp="__reactEvents$"+Rt,O0="__reactListeners$"+Rt,E0="__reactHandles$"+Rt,Cp="__reactResources$"+Rt,Cn="__reactMarker$"+Rt,$f="__reactLoad$"+Rt;function wr(e){delete e[_e],delete e[sa],delete e[O0],delete e[E0]}function Ul(e){var a;if(a=e[_e])return a;for(var t=e.parentNode;t;){if(a=t[fo]||t[_e]){if(t=a.alternate,a.child!==null||t!==null&&t.child!==null)for(e=Hm(e);e!==null;){if(t=e[_e])return t;e=Hm(e)}return a}e=t,t=e.parentNode}return null}function ro(e){if(e=e[_e]||e[fo]){var a=e.tag;if(a===5||a===6||a===13||a===31||a===26||a===27||a===3)return e}return null}function Ho(e){var a=e.tag;if(a===5||a===26||a===27||a===6)return e.stateNode;throw Error(y(33))}function Hu(e){var a=e[Cp];return a||(a=e[Cp]={hoistableStyles:new Map,hoistableScripts:new Map}),a}function qe(e){e[Cn]=!0}function gg(e){e[$f]=void 0}var hg=new Set,xg={};function $l(e,a){Qu(e,a),Qu(e+"Capture",a)}function Qu(e,a){for(xg[e]=a,e=0;e<a.length;e++)hg.add(a[e])}var z0=RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"),Sp={},bp={};function q0(e){return nd.call(bp,e)?!0:nd.call(Sp,e)?!1:z0.test(e)?bp[e]=!0:(Sp[e]=!0,!1)}var Q=!1;function Ip(){var e=Q;return Q=!1,e}function Df(e,a,t){if(q0(a))if(t===null)e.removeAttribute(a);else{switch(typeof t){case"undefined":case"function":case"symbol":e.removeAttribute(a);return;case"boolean":var l=a.toLowerCase().slice(0,5);if(l!=="data-"&&l!=="aria-"){e.removeAttribute(a);return}}e.setAttribute(a,t)}}function pf(e,a,t){if(t===null)e.removeAttribute(a);else{switch(typeof t){case"undefined":case"function":case"symbol":case"boolean":e.removeAttribute(a);return}e.setAttribute(a,t)}}function yt(e,a,t,l){if(l===null)e.removeAttribute(t);else{switch(typeof l){case"undefined":case"function":case"symbol":case"boolean":e.removeAttribute(t);return}e.setAttributeNS(a,t,l)}}function ga(e){switch(typeof e){case"bigint":case"boolean":case"number":case"string":case"undefined":return e;case"object":return e;default:return""}}function Lg(e){var a=e.type;return(e=e.nodeName)&&e.toLowerCase()==="input"&&(a==="checkbox"||a==="radio")}function U0(e,a,t){var l=Object.getOwnPropertyDescriptor(e.constructor.prototype,a);if(!e.hasOwnProperty(a)&&typeof l<"u"&&typeof l.get=="function"&&typeof l.set=="function"){var u=l.get,o=l.set;return Object.defineProperty(e,a,{configurable:!0,get:function(){return u.call(this)},set:function(n){t=""+n,o.call(this,n)}}),Object.defineProperty(e,a,{enumerable:l.enumerable}),{getValue:function(){return t},setValue:function(n){t=""+n},stopTracking:function(){e._valueTracker=null,delete e[a]}}}}function fd(e){if(!e._valueTracker){var a=Lg(e)?"checked":"value";e._valueTracker=U0(e,a,""+e[a])}}function vg(e){if(!e)return!1;var a=e._valueTracker;if(!a)return!0;var t=a.getValue(),l="";return e&&(l=Lg(e)?e.checked?"true":"false":e.value),e=l,e!==t?(a.setValue(e),!0):!1}var H0=/[\n"\\]/g;function Ra(e){return e.replace(H0,function(a){return"\\"+a.charCodeAt(0).toString(16)+" "})}function rd(e,a,t,l,u,o,n,f){e.name="",n!=null&&typeof n!="function"&&typeof n!="symbol"&&typeof n!="boolean"?e.type=n:e.removeAttribute("type"),a!=null?n==="number"?(a===0&&e.value===""||e.value!=a)&&(e.value=""+ga(a)):e.value!==""+ga(a)&&(e.value=""+ga(a)):n!=="submit"&&n!=="reset"||e.removeAttribute("value"),a!=null?n==="number"&&e.value==a?Ii(e,ga(e.value)):Ii(e,ga(a)):t!=null?Ii(e,ga(t)):l!=null&&e.removeAttribute("value"),u==null&&o!=null&&(e.defaultChecked=!!o),u!=null&&(e.checked=u&&typeof u!="function"&&typeof u!="symbol"),f!=null&&typeof f!="function"&&typeof f!="symbol"&&typeof f!="boolean"?e.name=""+ga(f):e.removeAttribute("name")}function yg(e,a,t,l,u,o,n,f){if(o!=null&&typeof o!="function"&&typeof o!="symbol"&&typeof o!="boolean"&&(e.type=o),a!=null||t!=null){if(!(o!=="submit"&&o!=="reset"||a!=null)){fd(e);return}t=t!=null?""+ga(t):"",a=a!=null?""+ga(a):t,f||a===e.value||(e.value=a),e.defaultValue=a}l=l??u,l=typeof l!="function"&&typeof l!="symbol"&&!!l,e.checked=f?e.checked:!!l,e.defaultChecked=!!l,n!=null&&typeof n!="function"&&typeof n!="symbol"&&typeof n!="boolean"&&(e.name=n),fd(e)}function Ii(e,a){e.defaultValue!==""+a&&(e.defaultValue=""+a)}function Nu(e,a,t,l){if(e=e.options,a){a={};for(var u=0;u<t.length;u++)a["$"+t[u]]=!0;for(t=0;t<e.length;t++)u=a.hasOwnProperty("$"+e[t].value),e[t].selected!==u&&(e[t].selected=u),u&&l&&(e[t].defaultSelected=!0)}else{for(t=""+ga(t),a=null,u=0;u<e.length;u++){if(e[u].value===t){e[u].selected=!0,l&&(e[u].defaultSelected=!0);return}a!==null||e[u].disabled||(a=e[u])}a!==null&&(a.selected=!0)}}function Cg(e,a,t){if(a!=null&&(a=""+ga(a),a!==e.value&&(e.value=a),t==null)){e.defaultValue!==a&&(e.defaultValue=a);return}e.defaultValue=t!=null?""+ga(t):""}function Sg(e,a,t,l){if(a==null){if(l!=null){if(t!=null)throw Error(y(92));if(Uo(l)){if(1<l.length)throw Error(y(93));l=l[0]}t=l}t==null&&(t=""),a=t}t=ga(a),e.defaultValue=t,l=e.textContent,l===t&&l!==""&&l!==null&&(e.value=l),fd(e)}function Ku(e,a){if(a){var t=e.firstChild;if(t&&t===e.lastChild&&t.nodeType===3){t.nodeValue=a;return}}e.textContent=a}var N0=new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));function wp(e,a,t){var l=a.indexOf("--")===0;t==null||typeof t=="boolean"||t===""?l?e.setProperty(a,""):a==="float"?e.cssFloat="":e[a]="":l?e.setProperty(a,t):typeof t!="number"||t===0||N0.has(a)?a==="float"?e.cssFloat=t:e[a]=(""+t).trim():e[a]=t+"px"}function bg(e,a,t){if(a!=null&&typeof a!="object")throw Error(y(62));if(e=e.style,t!=null){for(var l in t)!t.hasOwnProperty(l)||a!=null&&a.hasOwnProperty(l)||(l.indexOf("--")===0?e.setProperty(l,""):l==="float"?e.cssFloat="":e[l]="",Q=!0);for(var u in a)l=a[u],a.hasOwnProperty(u)&&t[u]!==l&&(wp(e,u,l),Q=!0)}else for(var o in a)a.hasOwnProperty(o)&&wp(e,o,a[o])}function cs(e){if(e.indexOf("-")===-1)return!1;switch(e){case"annotation-xml":case"color-profile":case"font-face":case"font-face-src":case"font-face-uri":case"font-face-format":case"font-face-name":case"missing-glyph":return!1;default:return!0}}var _0=new Map([["acceptCharset","accept-charset"],["htmlFor","for"],["httpEquiv","http-equiv"],["crossOrigin","crossorigin"],["accentHeight","accent-height"],["alignmentBaseline","alignment-baseline"],["arabicForm","arabic-form"],["baselineShift","baseline-shift"],["capHeight","cap-height"],["clipPath","clip-path"],["clipRule","clip-rule"],["colorInterpolation","color-interpolation"],["colorInterpolationFilters","color-interpolation-filters"],["colorProfile","color-profile"],["colorRendering","color-rendering"],["dominantBaseline","dominant-baseline"],["enableBackground","enable-background"],["fillOpacity","fill-opacity"],["fillRule","fill-rule"],["floodColor","flood-color"],["floodOpacity","flood-opacity"],["fontFamily","font-family"],["fontSize","font-size"],["fontSizeAdjust","font-size-adjust"],["fontStretch","font-stretch"],["fontStyle","font-style"],["fontVariant","font-variant"],["fontWeight","font-weight"],["glyphName","glyph-name"],["glyphOrientationHorizontal","glyph-orientation-horizontal"],["glyphOrientationVertical","glyph-orientation-vertical"],["horizAdvX","horiz-adv-x"],["horizOriginX","horiz-origin-x"],["imageRendering","image-rendering"],["letterSpacing","letter-spacing"],["lightingColor","lighting-color"],["markerEnd","marker-end"],["markerMid","marker-mid"],["markerStart","marker-start"],["maskType","mask-type"],["overlinePosition","overline-position"],["overlineThickness","overline-thickness"],["paintOrder","paint-order"],["panose-1","panose-1"],["pointerEvents","pointer-events"],["renderingIntent","rendering-intent"],["shapeRendering","shape-rendering"],["stopColor","stop-color"],["stopOpacity","stop-opacity"],["strikethroughPosition","strikethrough-position"],["strikethroughThickness","strikethrough-thickness"],["strokeDasharray","stroke-dasharray"],["strokeDashoffset","stroke-dashoffset"],["strokeLinecap","stroke-linecap"],["strokeLinejoin","stroke-linejoin"],["strokeMiterlimit","stroke-miterlimit"],["strokeOpacity","stroke-opacity"],["strokeWidth","stroke-width"],["textAnchor","text-anchor"],["textDecoration","text-decoration"],["textRendering","text-rendering"],["transformOrigin","transform-origin"],["underlinePosition","underline-position"],["underlineThickness","underline-thickness"],["unicodeBidi","unicode-bidi"],["unicodeRange","unicode-range"],["unitsPerEm","units-per-em"],["vAlphabetic","v-alphabetic"],["vHanging","v-hanging"],["vIdeographic","v-ideographic"],["vMathematical","v-mathematical"],["vectorEffect","vector-effect"],["vertAdvY","vert-adv-y"],["vertOriginX","vert-origin-x"],["vertOriginY","vert-origin-y"],["wordSpacing","word-spacing"],["writingMode","writing-mode"],["xmlnsXlink","xmlns:xlink"],["xHeight","x-height"]]),F0=/^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;function Bf(e){return F0.test(""+e)?"javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')":e}function ot(){}var id=null;function ps(e){return e=e.target||e.srcElement||window,e.correspondingUseElement&&(e=e.correspondingUseElement),e.nodeType===3?e.parentNode:e}var Mu=null,_u=null;function Ap(e){var a=ro(e);if(a&&(e=a.stateNode)){var t=e[sa]||null;e:switch(e=a.stateNode,a.type){case"input":if(rd(e,t.value,t.defaultValue,t.defaultValue,t.checked,t.defaultChecked,t.type,t.name),a=t.name,t.type==="radio"&&a!=null){for(t=e;t.parentNode;)t=t.parentNode;for(t=t.querySelectorAll('input[name="'+Ra(""+a)+'"][type="radio"]'),a=0;a<t.length;a++){var l=t[a];if(l!==e&&l.form===e.form){var u=l[sa]||null;if(!u)throw Error(y(90));rd(l,u.value,u.defaultValue,u.defaultValue,u.checked,u.defaultChecked,u.type,u.name)}}for(a=0;a<t.length;a++)l=t[a],l.form===e.form&&vg(l)}break e;case"textarea":Cg(e,t.value,t.defaultValue);break e;case"select":a=t.value,a!=null&&Nu(e,!!t.multiple,a,!1)}}}var wi=!1;function Ig(e,a,t){if(wi)return e(a,t);wi=!0;try{var l=e(a);return l}finally{if(wi=!1,(Mu!==null||_u!==null)&&(Nr(),Mu&&(a=Mu,e=_u,_u=Mu=null,Ap(a),e)))for(a=0;a<e.length;a++)Ap(e[a])}}function an(e,a){var t=e.stateNode;if(t===null)return null;var l=t[sa]||null;if(l===null)return null;t=l[a];e:switch(a){case"onClick":case"onClickCapture":case"onDoubleClick":case"onDoubleClickCapture":case"onMouseDown":case"onMouseDownCapture":case"onMouseMove":case"onMouseMoveCapture":case"onMouseUp":case"onMouseUpCapture":case"onMouseEnter":(l=!l.disabled)||(e=e.type,l=!(e==="button"||e==="input"||e==="select"||e==="textarea")),e=!l;break e;default:e=!1}if(e)return null;if(t&&typeof t!="function")throw Error(y(231,a,typeof t));return t}var At=!(typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"),dd=!1;if(At)try{yu={},Object.defineProperty(yu,"passive",{get:function(){dd=!0}}),window.addEventListener("test",yu,yu),window.removeEventListener("test",yu,yu)}catch{dd=!1}var yu,Jt=null,ms=null,Rf=null;function wg(){if(Rf)return Rf;var e,a=ms,t=a.length,l,u="value"in Jt?Jt.value:Jt.textContent,o=u.length;for(e=0;e<t&&a[e]===u[e];e++);var n=t-e;for(l=1;l<=n&&a[t-l]===u[o-l];l++);return Rf=u.slice(e,1<l?1-l:void 0)}function Of(e){var a=e.keyCode;return"charCode"in e?(e=e.charCode,e===0&&a===13&&(e=13)):e=a,e===10&&(e=13),32<=e||e===13?e:0}function mf(){return!0}function Tp(){return!1}function la(e){function a(t,l,u,o,n){this._reactName=t,this._targetInst=u,this.type=l,this.nativeEvent=o,this.target=n,this.currentTarget=null;for(var f in e)e.hasOwnProperty(f)&&(t=e[f],this[f]=t?t(o):o[f]);return this.isDefaultPrevented=(o.defaultPrevented!=null?o.defaultPrevented:o.returnValue===!1)?mf:Tp,this.isPropagationStopped=Tp,this}return fe(a.prototype,{preventDefault:function(){this.defaultPrevented=!0;var t=this.nativeEvent;t&&(t.preventDefault?t.preventDefault():typeof t.returnValue!="unknown"&&(t.returnValue=!1),this.isDefaultPrevented=mf)},stopPropagation:function(){var t=this.nativeEvent;t&&(t.stopPropagation?t.stopPropagation():typeof t.cancelBubble!="unknown"&&(t.cancelBubble=!0),this.isPropagationStopped=mf)},persist:function(){},isPersistent:mf}),a}var xl={eventPhase:0,bubbles:0,cancelable:0,timeStamp:function(e){return e.timeStamp||Date.now()},defaultPrevented:0,isTrusted:0},Ar=la(xl),Sn=fe({},xl,{view:0,detail:0}),G0=la(Sn),Ai,Ti,Bo,Tr=fe({},Sn,{screenX:0,screenY:0,clientX:0,clientY:0,pageX:0,pageY:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,getModifierState:gs,button:0,buttons:0,relatedTarget:function(e){return e.relatedTarget===void 0?e.fromElement===e.srcElement?e.toElement:e.fromElement:e.relatedTarget},movementX:function(e){return"movementX"in e?e.movementX:(e!==Bo&&(Bo&&e.type==="mousemove"?(Ai=e.screenX-Bo.screenX,Ti=e.screenY-Bo.screenY):Ti=Ai=0,Bo=e),Ai)},movementY:function(e){return"movementY"in e?e.movementY:Ti}}),kp=la(Tr),P0=fe({},Tr,{dataTransfer:0}),V0=la(P0),X0=fe({},Sn,{relatedTarget:0}),ki=la(X0),Y0=fe({},xl,{animationName:0,elapsedTime:0,pseudoElement:0}),j0=la(Y0),Z0=fe({},xl,{clipboardData:function(e){return"clipboardData"in e?e.clipboardData:window.clipboardData}}),Q0=la(Z0),K0=fe({},xl,{data:0}),Mp=la(K0),J0={Esc:"Escape",Spacebar:" ",Left:"ArrowLeft",Up:"ArrowUp",Right:"ArrowRight",Down:"ArrowDown",Del:"Delete",Win:"OS",Menu:"ContextMenu",Apps:"ContextMenu",Scroll:"ScrollLock",MozPrintableKey:"Unidentified"},W0={8:"Backspace",9:"Tab",12:"Clear",13:"Enter",16:"Shift",17:"Control",18:"Alt",19:"Pause",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",45:"Insert",46:"Delete",112:"F1",113:"F2",114:"F3",115:"F4",116:"F5",117:"F6",118:"F7",119:"F8",120:"F9",121:"F10",122:"F11",123:"F12",144:"NumLock",145:"ScrollLock",224:"Meta"},$0={Alt:"altKey",Control:"ctrlKey",Meta:"metaKey",Shift:"shiftKey"};function e1(e){var a=this.nativeEvent;return a.getModifierState?a.getModifierState(e):(e=$0[e])?!!a[e]:!1}function gs(){return e1}var a1=fe({},Sn,{key:function(e){if(e.key){var a=J0[e.key]||e.key;if(a!=="Unidentified")return a}return e.type==="keypress"?(e=Of(e),e===13?"Enter":String.fromCharCode(e)):e.type==="keydown"||e.type==="keyup"?W0[e.keyCode]||"Unidentified":""},code:0,location:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,repeat:0,locale:0,getModifierState:gs,charCode:function(e){return e.type==="keypress"?Of(e):0},keyCode:function(e){return e.type==="keydown"||e.type==="keyup"?e.keyCode:0},which:function(e){return e.type==="keypress"?Of(e):e.type==="keydown"||e.type==="keyup"?e.keyCode:0}}),t1=la(a1),l1=fe({},Tr,{pointerId:0,width:0,height:0,pressure:0,tangentialPressure:0,tiltX:0,tiltY:0,twist:0,pointerType:0,isPrimary:0}),Dp=la(l1),u1=fe({},xl,{submitter:0}),o1=la(u1),n1=fe({},Sn,{touches:0,targetTouches:0,changedTouches:0,altKey:0,metaKey:0,ctrlKey:0,shiftKey:0,getModifierState:gs}),f1=la(n1),r1=fe({},xl,{propertyName:0,elapsedTime:0,pseudoElement:0}),i1=la(r1),d1=fe({},Tr,{deltaX:function(e){return"deltaX"in e?e.deltaX:"wheelDeltaX"in e?-e.wheelDeltaX:0},deltaY:function(e){return"deltaY"in e?e.deltaY:"wheelDeltaY"in e?-e.wheelDeltaY:"wheelDelta"in e?-e.wheelDelta:0},deltaZ:0,deltaMode:0}),s1=la(d1),c1=fe({},xl,{newState:0,oldState:0,source:0}),p1=la(c1),m1=[9,13,27,32],hs=At&&"CompositionEvent"in window,Fo=null;At&&"documentMode"in document&&(Fo=document.documentMode);var g1=At&&"TextEvent"in window&&!Fo,Ag=At&&(!hs||Fo&&8<Fo&&11>=Fo),Bp=" ",Rp=!1;function Tg(e,a){switch(e){case"keyup":return m1.indexOf(a.keyCode)!==-1;case"keydown":return a.keyCode!==229;case"keypress":case"mousedown":case"focusout":return!0;default:return!1}}function kg(e){return e=e.detail,typeof e=="object"&&"data"in e?e.data:null}var Du=!1;function h1(e,a){switch(e){case"compositionend":return kg(a);case"keypress":return a.which!==32?null:(Rp=!0,Bp);case"textInput":return e=a.data,e===Bp&&Rp?null:e;default:return null}}function x1(e,a){if(Du)return e==="compositionend"||!hs&&Tg(e,a)?(e=wg(),Rf=ms=Jt=null,Du=!1,e):null;switch(e){case"paste":return null;case"keypress":if(!(a.ctrlKey||a.altKey||a.metaKey)||a.ctrlKey&&a.altKey){if(a.char&&1<a.char.length)return a.char;if(a.which)return String.fromCharCode(a.which)}return null;case"compositionend":return Ag&&a.locale!=="ko"?null:a.data;default:return null}}var L1={color:!0,date:!0,datetime:!0,"datetime-local":!0,email:!0,month:!0,number:!0,password:!0,range:!0,search:!0,tel:!0,text:!0,time:!0,url:!0,week:!0};function Op(e){var a=e&&e.nodeName&&e.nodeName.toLowerCase();return a==="input"?!!L1[e.type]:a==="textarea"}function Mg(e,a,t,l){Mu?_u?_u.push(l):_u=[l]:Mu=l,a=Cr(a,"onChange"),0<a.length&&(t=new Ar("onChange","change",null,t,l),e.push({event:t,listeners:a}))}var Go=null,tn=null;function v1(e){Ix(e,0)}function kr(e){var a=Ho(e);if(vg(a))return e}function Ep(e,a){if(e==="change")return a}var Dg=!1;At&&(At?(hf="oninput"in document,hf||(Mi=document.createElement("div"),Mi.setAttribute("oninput","return;"),hf=typeof Mi.oninput=="function"),gf=hf):gf=!1,Dg=gf&&(!document.documentMode||9<document.documentMode));var gf,hf,Mi;function zp(){Go&&(Go.detachEvent("onpropertychange",Bg),tn=Go=null)}function Bg(e){if(e.propertyName==="value"&&kr(tn)){var a=[];Mg(a,tn,e,ps(e)),Ig(v1,a)}}function y1(e,a,t){e==="focusin"?(zp(),Go=a,tn=t,Go.attachEvent("onpropertychange",Bg)):e==="focusout"&&zp()}function C1(e){if(e==="selectionchange"||e==="keyup"||e==="keydown")return kr(tn)}function S1(e,a){if(e==="click")return kr(a)}function b1(e,a){if(e==="input"||e==="change")return kr(a)}function I1(e,a){return e===a&&(e!==0||1/e===1/a)||e!==e&&a!==a}var ba=typeof Object.is=="function"?Object.is:I1;function ln(e,a){if(ba(e,a))return!0;if(typeof e!="object"||e===null||typeof a!="object"||a===null)return!1;var t=Object.keys(e),l=Object.keys(a);if(t.length!==l.length)return!1;for(l=0;l<t.length;l++){var u=t[l];if(!nd.call(a,u)||!ba(e[u],a[u]))return!1}return!0}function sd(e){if(e=e||(typeof document<"u"?document:void 0),typeof e>"u")return null;try{return e.activeElement||e.body}catch{return e.body}}function qp(e){for(;e&&e.firstChild;)e=e.firstChild;return e}function Up(e,a){var t=qp(e);e=0;for(var l;t;){if(t.nodeType===3){if(l=e+t.textContent.length,e<=a&&l>=a)return{node:t,offset:a-e};e=l}e:{for(;t;){if(t.nextSibling){t=t.nextSibling;break e}t=t.parentNode}t=void 0}t=qp(t)}}function Rg(e,a){return e&&a?e===a?!0:e&&e.nodeType===3?!1:a&&a.nodeType===3?Rg(e,a.parentNode):"contains"in e?e.contains(a):e.compareDocumentPosition?!!(e.compareDocumentPosition(a)&16):!1:!1}function Og(e){e=e!=null&&e.ownerDocument!=null&&e.ownerDocument.defaultView!=null?e.ownerDocument.defaultView:window;for(var a=sd(e.document);a instanceof e.HTMLIFrameElement;){try{var t=typeof a.contentWindow.location.href=="string"}catch{t=!1}if(t)e=a.contentWindow;else break;a=sd(e.document)}return a}function xs(e){var a=e&&e.nodeName&&e.nodeName.toLowerCase();return a&&(a==="input"&&(e.type==="text"||e.type==="search"||e.type==="tel"||e.type==="url"||e.type==="password")||a==="textarea"||e.contentEditable==="true")}var w1=At&&"documentMode"in document&&11>=document.documentMode,Bu=null,cd=null,Po=null,pd=!1;function Hp(e,a,t){var l=t.window===t?t.document:t.nodeType===9?t:t.ownerDocument;pd||Bu==null||Bu!==sd(l)||(l=Bu,"selectionStart"in l&&xs(l)?l={start:l.selectionStart,end:l.selectionEnd}:(l=(l.ownerDocument&&l.ownerDocument.defaultView||window).getSelection(),l={anchorNode:l.anchorNode,anchorOffset:l.anchorOffset,focusNode:l.focusNode,focusOffset:l.focusOffset}),Po&&ln(Po,l)||(Po=l,l=Cr(cd,"onSelect"),0<l.length&&(a=new Ar("onSelect","select",null,a,t),e.push({event:a,listeners:l}),a.target=Bu)))}function Rl(e,a){var t={};return t[e.toLowerCase()]=a.toLowerCase(),t["Webkit"+e]="webkit"+a,t["Moz"+e]="moz"+a,t}var Ru={animationend:Rl("Animation","AnimationEnd"),animationiteration:Rl("Animation","AnimationIteration"),animationstart:Rl("Animation","AnimationStart"),transitionrun:Rl("Transition","TransitionRun"),transitionstart:Rl("Transition","TransitionStart"),transitioncancel:Rl("Transition","TransitionCancel"),transitionend:Rl("Transition","TransitionEnd")},Di={},Eg={};At&&(Eg=document.createElement("div").style,"AnimationEvent"in window||(delete Ru.animationend.animation,delete Ru.animationiteration.animation,delete Ru.animationstart.animation),"TransitionEvent"in window||delete Ru.transitionend.transition);function eu(e){if(Di[e])return Di[e];if(!Ru[e])return e;var a=Ru[e],t;for(t in a)if(a.hasOwnProperty(t)&&t in Eg)return Di[e]=a[t];return e}var zg=eu("animationend"),qg=eu("animationiteration"),Ug=eu("animationstart"),A1=eu("transitionrun"),T1=eu("transitionstart"),k1=eu("transitioncancel"),Hg=eu("transitionend"),Ng=new Map,md="abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");md.push("scrollEnd");function ja(e,a){Ng.set(e,a),$l(a,[e])}var M1=0;function Tt(e,a){if(e.name!=null&&e.name!=="auto")return e.name;if(a.autoName!==null)return a.autoName;e=Ya.identifierPrefix;var t=M1++;return e="_"+e+"t_"+t.toString(32)+"_",a.autoName=e}function Np(e){if(e==null||typeof e=="string")return e;var a=null,t=ju;if(t!==null)for(var l=0;l<t.length;l++){var u=e[t[l]];if(u!=null){if(u==="none")return"none";a=a==null?u:a+(" "+u)}}return a??e.default}function Ot(e,a){return e=Np(e),a=Np(a),a==null?e==="auto"?null:e:a==="auto"?null:a}var er=typeof reportError=="function"?reportError:function(e){if(typeof window=="object"&&typeof window.ErrorEvent=="function"){var a=new window.ErrorEvent("error",{bubbles:!0,cancelable:!0,message:typeof e=="object"&&e!==null&&typeof e.message=="string"?String(e.message):String(e),error:e});if(!window.dispatchEvent(a))return}else if(typeof process=="object"&&typeof process.emit=="function"){process.emit("uncaughtException",e);return}console.error(e)},Ma=[],Ou=0,Ls=0;function Mr(){for(var e=Ou,a=Ls=Ou=0;a<e;){var t=Ma[a];Ma[a++]=null;var l=Ma[a];Ma[a++]=null;var u=Ma[a];Ma[a++]=null;var o=Ma[a];if(Ma[a++]=null,l!==null&&u!==null){var n=l.pending;n===null?u.next=u:(u.next=n.next,n.next=u),l.pending=u}o!==0&&_g(t,u,o)}}function Dr(e,a,t,l){Ma[Ou++]=e,Ma[Ou++]=a,Ma[Ou++]=t,Ma[Ou++]=l,Ls|=l,e.lanes|=l,e=e.alternate,e!==null&&(e.lanes|=l)}function vs(e,a,t,l){return Dr(e,a,t,l),ar(e)}function au(e,a){return Dr(e,null,null,a),ar(e)}function _g(e,a,t){e.lanes|=t;var l=e.alternate;l!==null&&(l.lanes|=t);for(var u=!1,o=e.return;o!==null;)o.childLanes|=t,l=o.alternate,l!==null&&(l.childLanes|=t),o.tag===22&&(e=o.stateNode,e===null||e._visibility&1||(u=!0)),e=o,o=o.return;return e.tag===3?(o=e.stateNode,u&&a!==null&&(u=31-Ca(t),e=o.hiddenUpdates,l=e[u],l===null?e[u]=[a]:l.push(a),a.lane=t|536870912),o):null}function ar(e){if(50<$o)throw $o=0,Pf=null,Error(y(185));for(var a=e.return;a!==null;)e=a,a=e.return;return e.tag===3?e.stateNode:null}var Eu={};function D1(e,a,t,l){this.tag=e,this.key=t,this.sibling=this.child=this.return=this.stateNode=this.type=this.elementType=null,this.index=0,this.refCleanup=this.ref=null,this.pendingProps=a,this.dependencies=this.memoizedState=this.updateQueue=this.memoizedProps=null,this.mode=l,this.subtreeFlags=this.flags=0,this.deletions=null,this.childLanes=this.lanes=0,this.alternate=null}function ra(e,a,t,l){return new D1(e,a,t,l)}function ys(e){return e=e.prototype,!(!e||!e.isReactComponent)}function It(e,a){var t=e.alternate;return t===null?(t=ra(e.tag,a,e.key,e.mode),t.elementType=e.elementType,t.type=e.type,t.stateNode=e.stateNode,t.alternate=e,e.alternate=t):(t.pendingProps=a,t.type=e.type,t.flags=0,t.subtreeFlags=0,t.deletions=null),t.flags=e.flags&1206910976,t.childLanes=e.childLanes,t.lanes=e.lanes,t.child=e.child,t.memoizedProps=e.memoizedProps,t.memoizedState=e.memoizedState,t.updateQueue=e.updateQueue,a=e.dependencies,t.dependencies=a===null?null:{lanes:a.lanes,firstContext:a.firstContext},t.sibling=e.sibling,t.index=e.index,t.ref=e.ref,t.refCleanup=e.refCleanup,t}function Fg(e,a){e.flags&=1206910978;var t=e.alternate;return t===null?(e.childLanes=0,e.lanes=a,e.child=null,e.subtreeFlags=0,e.memoizedProps=null,e.memoizedState=null,e.updateQueue=null,e.dependencies=null,e.stateNode=null):(e.childLanes=t.childLanes,e.lanes=t.lanes,e.child=t.child,e.subtreeFlags=0,e.deletions=null,e.memoizedProps=t.memoizedProps,e.memoizedState=t.memoizedState,e.updateQueue=t.updateQueue,e.type=t.type,a=t.dependencies,e.dependencies=a===null?null:{lanes:a.lanes,firstContext:a.firstContext}),e}function Ef(e,a,t,l,u,o){var n=0;if(l=e,typeof l=="function")ys(l)&&(n=1);else if(typeof l=="string")n=ty(e,t,rt.current)?26:e==="html"||e==="head"||e==="body"?27:5;else e:switch(l){case ad:return e=ra(31,t,a,u),e.elementType=ad,e.lanes=o,e;case Tu:return _l(t.children,u,o,a);case ug:n=8,u|=24;break;case Wi:return e=ra(12,t,a,u|2),e.elementType=Wi,e.lanes=o,e;case $i:return e=ra(13,t,a,u),e.elementType=$i,e.lanes=o,e;case ed:return e=ra(19,t,a,u),e.elementType=ed,e.lanes=o,e;case x0:case td:return e=u|32,e=ra(30,t,a,e),e.elementType=td,e.lanes=o,e.stateNode={autoName:null,paired:null,clones:null,ref:null},e;default:if(typeof l=="object"&&l!==null)switch(l.$$typeof){case ut:n=10;break e;case og:n=9;break e;case fs:n=11;break e;case rs:n=14;break e;case jt:n=16,l=null;break e}n=29,t=Error(y(130,e===null?"null":typeof e,"")),l=null}return a=ra(n,t,a,u),a.elementType=e,a.type=l,a.lanes=o,a}function _l(e,a,t,l){return e=ra(7,e,l,a),e.lanes=t,e}function Bi(e,a,t){return e=ra(6,e,null,a),e.lanes=t,e}function Gg(e){var a=ra(18,null,null,0);return a.stateNode=e,a}function Ri(e,a,t){return a=ra(4,e.children!==null?e.children:[],e.key,a),a.lanes=t,a.stateNode={containerInfo:e.containerInfo,pendingChildren:null,implementation:e.implementation},a}var _p=new WeakMap;function Oa(e,a){if(typeof e=="object"&&e!==null){var t=_p.get(e);return t!==void 0?t:(a={value:e,source:a,stack:Lp(a)},_p.set(e,a),a)}return{value:e,source:a,stack:Lp(a)}}var zu=[],qu=0,tr=null,un=0,Da=[],Ba=0,cl=null,nt=1,ft="";function St(e,a){zu[qu++]=un,zu[qu++]=tr,tr=e,un=a}function Pg(e,a,t){Da[Ba++]=nt,Da[Ba++]=ft,Da[Ba++]=cl,cl=e;var l=nt;e=ft;var u=32-Ca(l)-1;l&=~(1<<u),t+=1;var o=32-Ca(a)+u;if(30<o){var n=u-u%5;o=(l&(1<<n)-1).toString(32),l>>=n,u-=n,nt=1<<32-Ca(a)+u|t<<u|l,ft=o+e}else nt=1<<o|t<<u|l,ft=e}function Br(e){e.return!==null&&(St(e,1),Pg(e,1,0))}function Cs(e){for(;e===tr;)tr=zu[--qu],zu[qu]=null,un=zu[--qu],zu[qu]=null;for(;e===cl;)cl=Da[--Ba],Da[Ba]=null,ft=Da[--Ba],Da[Ba]=null,nt=Da[--Ba],Da[Ba]=null}function Vg(e,a){Da[Ba++]=nt,Da[Ba++]=ft,Da[Ba++]=cl,nt=a.id,ft=a.overflow,cl=e}var Ue=null,ce=null,_=!1,ll=null,Ea=!1,gd=Error(y(519));function pl(e){var a=Error(y(418,1<arguments.length&&arguments[1]!==void 0&&arguments[1]?"text":"HTML",""));throw on(Oa(a,e)),gd}function Fp(e){var a=e.stateNode,t=e.type,l=e.memoizedProps;switch(a[_e]=e,a[sa]=l,t){case"dialog":F("cancel",a),F("close",a);break;case"iframe":case"object":case"embed":F("load",a);break;case"video":case"audio":for(t=0;t<dn.length;t++)F(dn[t],a);break;case"source":F("error",a);break;case"img":case"image":case"link":F("error",a),F("load",a);break;case"details":F("toggle",a);break;case"input":F("invalid",a),yg(a,l.value,l.defaultValue,l.checked,l.defaultChecked,l.type,l.name,!0);break;case"select":F("invalid",a);break;case"textarea":F("invalid",a),Sg(a,l.value,l.defaultValue,l.children)}t=l.children,typeof t!="string"&&typeof t!="number"&&typeof t!="bigint"||a.textContent===""+t||l.suppressHydrationWarning===!0||Ax(a.textContent,t)?(l.popover!=null&&(F("beforetoggle",a),F("toggle",a)),l.onScroll!=null&&F("scroll",a),l.onScrollEnd!=null&&F("scrollend",a),l.onClick!=null&&(a.onclick=ot),a=!0):a=!1,a||pl(e,!0)}function lr(e){for(Ue=e.return;Ue;)switch(Ue.tag){case 5:case 31:case 13:Ea=!1;return;case 27:case 3:Ea=!0;return;default:Ue=Ue.return}}function Cu(e){if(e!==Ue)return!1;if(!_)return lr(e),_=!0,!1;var a=e.tag,t;if((t=a!==3&&a!==27)&&((t=a===5)&&(t=e.type,t=!(t!=="form"&&t!=="button")||$d(e.type,e.memoizedProps)),t=!t),t&&ce&&pl(e),lr(e),a===13){if(e=e.memoizedState,e=e!==null?e.dehydrated:null,!e)throw Error(y(317));ce=Um(e)}else if(a===31){if(e=e.memoizedState,e=e!==null?e.dehydrated:null,!e)throw Error(y(317));ce=Um(e)}else a===27?(a=ce,Ll(e.type)?(e=ls,ls=null,ce=e):ce=a):ce=Ue?za(e.stateNode.nextSibling):null;return!0}function Vl(){ce=Ue=null,_=!1}function Oi(){var e=ll;return e!==null&&(na===null?na=e:na.push.apply(na,e),ll=null),e}function on(e){ll===null?ll=[e]:ll.push(e)}var hd=st(null),tu=null,bt=null;function Wt(e,a,t){pe(hd,a._currentValue),a._currentValue=t}function wt(e){e._currentValue=hd.current,Ge(hd)}function zf(e,a,t){for(;e!==null;){var l=e.alternate;if((e.childLanes&a)!==a?(e.childLanes|=a,l!==null&&(l.childLanes|=a)):l!==null&&(l.childLanes&a)!==a&&(l.childLanes|=a),e===t)break;e=e.return}}function xd(e,a,t,l){var u=e.child;for(u!==null&&(u.return=e);u!==null;){var o=u.dependencies;if(o!==null){var n=u.child;o=o.firstContext;e:for(;o!==null;){var f=o;o=u;for(var r=0;r<a.length;r++)if(f.context===a[r]){o.lanes|=t,f=o.alternate,f!==null&&(f.lanes|=t),zf(o.return,t,e),l||(n=null);break e}o=f.next}}else if(u.tag===18){if(n=u.return,n===null)throw Error(y(341));n.lanes|=t,o=n.alternate,o!==null&&(o.lanes|=t),zf(n,t,e),n=null}else u.tag===13&&u.memoizedState!==null&&u.memoizedState.dehydrated===null?(u.lanes|=t,n=u.alternate,n!==null&&(n.lanes|=t),zf(u.return,t,e),n=u.child,n=n!==null?n.sibling:null):n=u.child;if(n!==null)n.return=u;else for(n=u;n!==null;){if(n===e){n=null;break}if(u=n.sibling,u!==null){u.return=n.return,n=u;break}n=n.return}u=n}}function Xl(e,a,t,l){e=null;for(var u=a,o=!1;u!==null;){if(!o){if((u.flags&524288)!==0)o=!0;else if((u.flags&262144)!==0)break}if(u.tag===10){var n=u.alternate;if(n===null)throw Error(y(387));if(n=n.memoizedProps,n!==null){var f=u.type;ba(u.pendingProps.value,n.value)||(e!==null?e.push(f):e=[f])}}else if(u===Qf.current){if(n=u.alternate,n===null)throw Error(y(387));n.memoizedState.memoizedState!==u.memoizedState.memoizedState&&(e!==null?e.push(uo):e=[uo])}u=u.return}return e!==null&&xd(a,e,t,l),a.flags|=262144,e!==null}function ur(e){for(e=e.firstContext;e!==null;){if(!ba(e.context._currentValue,e.memoizedValue))return!0;e=e.next}return!1}function Yl(e){tu=e,bt=null,e=e.dependencies,e!==null&&(e.firstContext=null)}function Fe(e){return Xg(tu,e)}function xf(e,a){return tu===null&&Yl(e),Xg(e,a)}function Xg(e,a){var t=a._currentValue;if(a={context:a,memoizedValue:t,next:null},bt===null){if(e===null)throw Error(y(308));bt=a,e.dependencies={lanes:0,firstContext:a},e.flags|=524288}else bt=bt.next=a;return t}var B1=typeof AbortController<"u"?AbortController:function(){var e=[],a=this.signal={aborted:!1,addEventListener:function(t,l){e.push(l)}};this.abort=function(){a.aborted=!0,e.forEach(function(t){return t()})}},R1=De.unstable_scheduleCallback,O1=De.unstable_NormalPriority,we={$$typeof:ut,Consumer:null,Provider:null,_currentValue:null,_currentValue2:null,_threadCount:0};function Ss(){return{controller:new B1,data:new Map,refCount:0}}function bn(e){e.refCount--,e.refCount===0&&R1(O1,function(){e.controller.abort()})}function Gp(e,a){if((e.pendingLanes&4194048)!==0){var t=e.transitionTypes;for(t===null&&(t=e.transitionTypes=[]),e=0;e<a.length;e++){var l=a[e];t.indexOf(l)===-1&&t.push(l)}}}var No=null;function E1(e){var a=e.transitionTypes;return e.transitionTypes=null,a}var Vo=null,Ld=0,jl=0,Fu=null;function z1(e,a){if(Vo===null){var t=Vo=[];Ld=0,jl=Ks(),Fu={status:"pending",value:void 0,then:function(l){t.push(l)}}}return Ld++,a.then(Pp,Pp),a}function Pp(){if(--Ld===0&&(No=null,Vo!==null)){Fu!==null&&(Fu.status="fulfilled");var e=Vo;Vo=null,jl=0,Fu=null;for(var a=0;a<e.length;a++)(0,e[a])()}}function q1(e,a){var t=[],l={status:"pending",value:null,reason:null,then:function(u){t.push(u)}};return e.then(function(){l.status="fulfilled",l.value=a;for(var u=0;u<t.length;u++)(0,t[u])(a)},function(u){for(l.status="rejected",l.reason=u,u=0;u<t.length;u++)(0,t[u])(void 0)}),l}var Vp=z.S;z.S=function(e,a){if(ix=va(),typeof a=="object"&&a!==null&&typeof a.then=="function"&&z1(e,a),No!==null)for(var t=ao;t!==null;)Gp(t,No),t=t.next;if(t=e.types,t!==null){for(var l=ao;l!==null;)Gp(l,t),l=l.next;if(jl!==0){l=No,l===null&&(l=No=[]);for(var u=0;u<t.length;u++){var o=t[u];l.indexOf(o)===-1&&l.push(o)}}}Vp!==null&&Vp(e,a)};var Fl=st(null);function bs(){var e=Fl.current;return e!==null?e:ne.pooledCache}function qf(e,a){a===null?pe(Fl,Fl.current):pe(Fl,a.pool)}function Yg(){var e=bs();return e===null?null:{parent:we._currentValue,pool:e}}var io=Error(y(460)),Is=Error(y(474)),Rr=Error(y(542)),or={then:function(){}};function Xp(e){return e=e.status,e==="fulfilled"||e==="rejected"}function jg(e,a,t){switch(t=e[t],t===void 0?e.push(a):t!==a&&(a.then(ot,ot),a=t),a.status){case"fulfilled":return a.value;case"rejected":throw e=a.reason,jp(e),e===void 0&&!("reason"in a)?Error(y(600)):e;default:if(typeof a.status=="string")a.then(ot,ot);else{if(e=ne,e!==null&&100<e.shellSuspendCounter)throw Error(y(482));e=a,e.status="pending",e.then(function(l){if(a.status==="pending"){var u=a;u.status="fulfilled",u.value=l}},function(l){if(a.status==="pending"){var u=a;u.status="rejected",u.reason=l}})}switch(a.status){case"fulfilled":return a.value;case"rejected":throw e=a.reason,jp(e),e}throw Gl=a,io}}function zl(e){try{var a=e._init;return a(e._payload)}catch(t){throw t!==null&&typeof t=="object"&&typeof t.then=="function"?(Gl=t,io):t}}var Gl=null;function Yp(){if(Gl===null)throw Error(y(459));var e=Gl;return Gl=null,e}function jp(e){if(e===io||e===Rr)throw Error(y(483))}var Gu=null,nn=0;function Lf(e){var a=nn;return nn+=1,Gu===null&&(Gu=[]),jg(Gu,e,a)}function Vt(e,a){a=a.props.ref,e.ref=a!==void 0?a:null}function vf(e,a){throw a.$$typeof===h0?Error(y(525)):(e=Object.prototype.toString.call(a),Error(y(31,e==="[object Object]"?"object with keys {"+Object.keys(a).join(", ")+"}":e)))}function Zg(e){function a(m,d){if(e){var g=m.deletions;g===null?(m.deletions=[d],m.flags|=16):g.push(d)}}function t(m,d){if(!e)return null;for(;d!==null;)a(m,d),d=d.sibling;return null}function l(m){for(var d=new Map;m!==null;)m.key===null?d.set(m.index,m):d.set(m.key,m),m=m.sibling;return d}function u(m,d){return m=It(m,d),m.index=0,m.sibling=null,m}function o(m,d,g){return m.index=g,e?(g=m.alternate,g!==null?(g=g.index,g<d?(m.flags|=2,d):g):(m.flags|=134217730,d)):(m.flags|=1048576,d)}function n(m){return e&&m.alternate===null&&(m.flags|=134217730),m}function f(m,d,g,x){return d===null||d.tag!==6?(d=Bi(g,m.mode,x),d.return=m,d):(d=u(d,g),d.return=m,d)}function r(m,d,g,x){var w=g.type;return w===Tu?(m=p(m,d,g.props.children,x,g.key),Vt(m,g),m):d!==null&&(d.elementType===w||typeof w=="object"&&w!==null&&w.$$typeof===jt&&zl(w)===d.type)?(d=u(d,g.props),Vt(d,g),d.return=m,d):(d=Ef(g.type,g.key,g.props,null,m.mode,x),Vt(d,g),d.return=m,d)}function i(m,d,g,x){return d===null||d.tag!==4||d.stateNode.containerInfo!==g.containerInfo||d.stateNode.implementation!==g.implementation?(d=Ri(g,m.mode,x),d.return=m,d):(d=u(d,g.children||[]),d.return=m,d)}function p(m,d,g,x,w){return d===null||d.tag!==7?(d=_l(g,m.mode,x,w),d.return=m,d):(d=u(d,g),d.return=m,d)}function h(m,d,g){if(typeof d=="string"&&d!==""||typeof d=="number"||typeof d=="bigint")return d=Bi(""+d,m.mode,g),d.return=m,d;if(typeof d=="object"&&d!==null){switch(d.$$typeof){case rf:return g=Ef(d.type,d.key,d.props,null,m.mode,g),Vt(g,d),g.return=m,g;case qo:return d=Ri(d,m.mode,g),d.return=m,d;case jt:return d=zl(d),h(m,d,g)}if(Uo(d)||Do(d))return d=_l(d,m.mode,g,null),d.return=m,d;if(typeof d.then=="function")return h(m,Lf(d),g);if(d.$$typeof===ut)return h(m,xf(m,d),g);vf(m,d)}return null}function s(m,d,g,x){var w=d!==null?d.key:null;if(typeof g=="string"&&g!==""||typeof g=="number"||typeof g=="bigint")return w!==null?null:f(m,d,""+g,x);if(typeof g=="object"&&g!==null){switch(g.$$typeof){case rf:return g.key===w?r(m,d,g,x):null;case qo:return g.key===w?i(m,d,g,x):null;case jt:return g=zl(g),s(m,d,g,x)}if(Uo(g)||Do(g))return w!==null?null:p(m,d,g,x,null);if(typeof g.then=="function")return s(m,d,Lf(g),x);if(g.$$typeof===ut)return s(m,d,xf(m,g),x);vf(m,g)}return null}function c(m,d,g,x,w){if(typeof x=="string"&&x!==""||typeof x=="number"||typeof x=="bigint")return m=m.get(g)||null,f(d,m,""+x,w);if(typeof x=="object"&&x!==null){switch(x.$$typeof){case rf:return m=m.get(x.key===null?g:x.key)||null,r(d,m,x,w);case qo:return m=m.get(x.key===null?g:x.key)||null,i(d,m,x,w);case jt:return x=zl(x),c(m,d,g,x,w)}if(Uo(x)||Do(x))return m=m.get(g)||null,p(d,m,x,w,null);if(typeof x.then=="function")return c(m,d,g,Lf(x),w);if(x.$$typeof===ut)return c(m,d,g,xf(d,x),w);vf(d,x)}return null}function v(m,d,g,x){for(var w=null,B=null,T=d,I=d=0,q=null;T!==null&&I<g.length;I++){T.index>I?(q=T,T=null):q=T.sibling;var E=s(m,T,g[I],x);if(E===null){T===null&&(T=q);break}e&&T&&E.alternate===null&&a(m,T),d=o(E,d,I),B===null?w=E:B.sibling=E,B=E,T=q}if(I===g.length)return t(m,T),_&&St(m,I),w;if(T===null){for(;I<g.length;I++)T=h(m,g[I],x),T!==null&&(d=o(T,d,I),B===null?w=T:B.sibling=T,B=T);return _&&St(m,I),w}for(T=l(T);I<g.length;I++)q=c(T,m,I,g[I],x),q!==null&&(e&&(E=q.alternate,E!==null&&T.delete(E.key===null?I:E.key)),d=o(q,d,I),B===null?w=q:B.sibling=q,B=q);return e&&T.forEach(function(P){return a(m,P)}),_&&St(m,I),w}function b(m,d,g,x){if(g==null)throw Error(y(151));for(var w=null,B=null,T=d,I=d=0,q=null,E=g.next();T!==null&&!E.done;I++,E=g.next()){T.index>I?(q=T,T=null):q=T.sibling;var P=s(m,T,E.value,x);if(P===null){T===null&&(T=q);break}e&&T&&P.alternate===null&&a(m,T),d=o(P,d,I),B===null?w=P:B.sibling=P,B=P,T=q}if(E.done)return t(m,T),_&&St(m,I),w;if(T===null){for(;!E.done;I++,E=g.next())E=h(m,E.value,x),E!==null&&(d=o(E,d,I),B===null?w=E:B.sibling=E,B=E);return _&&St(m,I),w}for(T=l(T);!E.done;I++,E=g.next())E=c(T,m,I,E.value,x),E!==null&&(e&&(q=E.alternate,q!==null&&T.delete(q.key===null?I:q.key)),d=o(E,d,I),B===null?w=E:B.sibling=E,B=E);return e&&T.forEach(function(R){return a(m,R)}),_&&St(m,I),w}function D(m,d,g,x){if(typeof g=="object"&&g!==null&&g.type===Tu&&g.key===null&&g.props.ref===void 0&&(g=g.props.children),typeof g=="object"&&g!==null){switch(g.$$typeof){case rf:e:{for(var w=g.key;d!==null;){if(d.key===w){if(w=g.type,w===Tu){if(d.tag===7){t(m,d.sibling),x=u(d,g.props.children),Vt(x,g),x.return=m,m=x;break e}}else if(d.elementType===w||typeof w=="object"&&w!==null&&w.$$typeof===jt&&zl(w)===d.type){t(m,d.sibling),x=u(d,g.props),Vt(x,g),x.return=m,m=x;break e}t(m,d);break}else a(m,d);d=d.sibling}g.type===Tu?(x=_l(g.props.children,m.mode,x,g.key),Vt(x,g),x.return=m,m=x):(x=Ef(g.type,g.key,g.props,null,m.mode,x),Vt(x,g),x.return=m,m=x)}return n(m);case qo:e:{for(w=g.key;d!==null;){if(d.key===w)if(d.tag===4&&d.stateNode.containerInfo===g.containerInfo&&d.stateNode.implementation===g.implementation){t(m,d.sibling),x=u(d,g.children||[]),x.return=m,m=x;break e}else{t(m,d);break}else a(m,d);d=d.sibling}x=Ri(g,m.mode,x),x.return=m,m=x}return n(m);case jt:return g=zl(g),D(m,d,g,x)}if(Uo(g))return v(m,d,g,x);if(Do(g)){if(w=Do(g),typeof w!="function")throw Error(y(150));return g=w.call(g),b(m,d,g,x)}if(typeof g.then=="function")return D(m,d,Lf(g),x);if(g.$$typeof===ut)return D(m,d,xf(m,g),x);vf(m,g)}return typeof g=="string"&&g!==""||typeof g=="number"||typeof g=="bigint"?(g=""+g,d!==null&&d.tag===6?(t(m,d.sibling),x=u(d,g),x.return=m,m=x):(t(m,d),x=Bi(g,m.mode,x),x.return=m,m=x),n(m)):t(m,d)}return function(m,d,g,x){try{nn=0;var w=D(m,d,g,x);return Gu=null,w}catch(T){if(T===io||T===Rr)throw T;var B=ra(29,T,null,m.mode);return B.lanes=x,B.return=m,B}}}var Zl=Zg(!0),Qg=Zg(!1),Zt=!1;function ws(e){e.updateQueue={baseState:e.memoizedState,firstBaseUpdate:null,lastBaseUpdate:null,shared:{pending:null,lanes:0,hiddenCallbacks:null},callbacks:null}}function vd(e,a){e=e.updateQueue,a.updateQueue===e&&(a.updateQueue={baseState:e.baseState,firstBaseUpdate:e.firstBaseUpdate,lastBaseUpdate:e.lastBaseUpdate,shared:e.shared,callbacks:null})}function ul(e){return{lane:e,tag:0,payload:null,callback:null,next:null}}function ol(e,a,t){var l=e.updateQueue;if(l===null)return null;if(l=l.shared,(K&2)!==0){var u=l.pending;return u===null?a.next=a:(a.next=u.next,u.next=a),l.pending=a,a=ar(e),_g(e,null,t),a}return Dr(e,l,a,t),ar(e)}function Xo(e,a,t){if(a=a.updateQueue,a!==null&&(a=a.shared,(t&4194048)!==0)){var l=a.lanes;l&=e.pendingLanes,t|=l,a.lanes=t,cg(e,t)}}function Ei(e,a){var t=e.updateQueue,l=e.alternate;if(l!==null&&(l=l.updateQueue,t===l)){var u=null,o=null;if(t=t.firstBaseUpdate,t!==null){do{var n={lane:t.lane,tag:t.tag,payload:t.payload,callback:null,next:null};o===null?u=o=n:o=o.next=n,t=t.next}while(t!==null);o===null?u=o=a:o=o.next=a}else u=o=a;t={baseState:l.baseState,firstBaseUpdate:u,lastBaseUpdate:o,shared:l.shared,callbacks:l.callbacks},e.updateQueue=t;return}e=t.lastBaseUpdate,e===null?t.firstBaseUpdate=a:e.next=a,t.lastBaseUpdate=a}var yd=!1;function Yo(){if(yd){var e=Fu;if(e!==null)throw e}}function jo(e,a,t,l){yd=!1;var u=e.updateQueue;Zt=!1;var o=u.firstBaseUpdate,n=u.lastBaseUpdate,f=u.shared.pending;if(f!==null){u.shared.pending=null;var r=f,i=r.next;r.next=null,n===null?o=i:n.next=i,n=r;var p=e.alternate;p!==null&&(p=p.updateQueue,f=p.lastBaseUpdate,f!==n&&(f===null?p.firstBaseUpdate=i:f.next=i,p.lastBaseUpdate=r))}if(o!==null){var h=u.baseState;n=0,p=i=r=null,f=o;do{var s=f.lane&-536870913,c=s!==f.lane;if(c?(V&s)===s:(l&s)===s){s!==0&&s===jl&&(yd=!0),p!==null&&(p=p.next={lane:0,tag:f.tag,payload:f.payload,callback:null,next:null});e:{var v=e,b=f;s=a;var D=t;switch(b.tag){case 1:if(v=b.payload,typeof v=="function"){h=v.call(D,h,s);break e}h=v;break e;case 3:v.flags=v.flags&-65537|128;case 0:if(v=b.payload,s=typeof v=="function"?v.call(D,h,s):v,s==null)break e;h=fe({},h,s);break e;case 2:Zt=!0}}s=f.callback,s!==null&&(e.flags|=64,c&&(e.flags|=8192),c=u.callbacks,c===null?u.callbacks=[s]:c.push(s))}else c={lane:s,tag:f.tag,payload:f.payload,callback:f.callback,next:null},p===null?(i=p=c,r=h):p=p.next=c,n|=s;if(f=f.next,f===null){if(f=u.shared.pending,f===null)break;c=f,f=c.next,c.next=null,u.lastBaseUpdate=c,u.shared.pending=null}}while(!0);p===null&&(r=h),u.baseState=r,u.firstBaseUpdate=i,u.lastBaseUpdate=p,o===null&&(u.shared.lanes=0),hl|=n,e.lanes=n,e.memoizedState=h}}function Kg(e,a){if(typeof e!="function")throw Error(y(191,e));e.call(a)}function Jg(e,a){var t=e.callbacks;if(t!==null)for(e.callbacks=null,e=0;e<t.length;e++)Kg(t[e],a)}var ml=st(null),nr=st(0);function Zp(e,a){e=Bt,pe(nr,e),pe(ml,a),Bt=e|a.baseLanes}function Cd(){pe(nr,Bt),pe(ml,ml.current)}function As(){Bt=nr.current,Ge(ml),Ge(nr)}var Xe=st(null),Qe=null;function nl(e){var a=e.alternate;pe(Pe,Pe.current&1),pe(Xe,e),Qe===null&&(a===null||ml.current!==null||a.memoizedState!==null)&&(Qe=e)}function Sd(e){pe(Pe,Pe.current),pe(Xe,e),Qe===null&&(Qe=e)}function Wg(e){e.tag===22?(pe(Pe,Pe.current),pe(Xe,e),Qe===null&&(Qe=e)):fl()}function fl(){pe(Pe,Pe.current),pe(Xe,Xe.current)}function ha(e){Ge(Xe),Qe===e&&(Qe=null),Ge(Pe)}var Pe=st(0);function fn(e,a){pe(Xe,Xe.current),pe(Pe,a)}function Ts(e){Ge(Pe),Ge(Xe),Qe===e&&(Qe=null)}function fr(e){for(var a=e;a!==null;){if(a.tag===13){var t=a.memoizedState;if(t!==null&&(t=t.dehydrated,t===null||ts(t)||ec(t)))return a}else if(a.tag===19&&a.memoizedProps.revealOrder!=="independent"){if((a.flags&128)!==0)return a}else if(a.child!==null){a.child.return=a,a=a.child;continue}if(a===e)break;for(;a.sibling===null;){if(a.return===null||a.return===e)return null;a=a.return}a.sibling.return=a.return,a=a.sibling}return null}var kt=0,N=null,oe=null,Ie=null,rr=!1,Pu=!1,Ql=!1,ir=0,rn=0,Vu=null,U1=0;function ve(){throw Error(y(321))}function ks(e,a){if(a===null)return!1;for(var t=0;t<a.length&&t<e.length;t++)if(!ba(e[t],a[t]))return!1;return!0}function Ms(e,a,t,l,u,o){return kt=o,N=a,a.memoizedState=null,a.updateQueue=null,a.lanes=0,z.H=e===null||e.memoizedState===null?Mh:Dh,Ql=!1,o=t(l,u),Ql=!1,Pu&&(o=eh(a,t,l,u)),$g(e),o}function $g(e){z.H=dr;var a=oe!==null&&oe.next!==null;if(kt=0,Ie=oe=N=null,rr=!1,rn=0,Vu=null,a)throw Error(y(300));e===null||Ae||(e=e.dependencies,e!==null&&ur(e)&&(Ae=!0))}function eh(e,a,t,l){N=e;var u=0;do{if(Pu&&(Vu=null),rn=0,Pu=!1,25<=u)throw Error(y(301));if(u+=1,Ie=oe=null,e.updateQueue!=null){var o=e.updateQueue;o.lastEffect=null,o.events=null,o.stores=null,o.memoCache!=null&&(o.memoCache.index=0)}z.H=X1,o=a(t,l)}while(Pu);return o}function H1(){var e=z.H,a=e.useState()[0];return a=typeof a.then=="function"?In(a):a,e=e.useState()[0],(oe!==null?oe.memoizedState:null)!==e&&(N.flags|=1024),a}function Ds(){var e=ir!==0;return ir=0,e}function Bs(e,a,t){a.updateQueue=e.updateQueue,a.flags&=-2053,e.lanes&=~t}function Rs(e){if(rr){for(e=e.memoizedState;e!==null;){var a=e.queue;a!==null&&(a.pending=null),e=e.next}rr=!1}kt=0,Ie=oe=N=null,Pu=!1,rn=ir=0,Vu=null}function ta(){var e={memoizedState:null,baseState:null,baseQueue:null,queue:null,next:null};return Ie===null?N.memoizedState=Ie=e:Ie=Ie.next=e,Ie}function Ce(){if(oe===null){var e=N.alternate;e=e!==null?e.memoizedState:null}else e=oe.next;var a=Ie===null?N.memoizedState:Ie.next;if(a!==null)Ie=a,oe=e;else{if(e===null)throw N.alternate===null?Error(y(467)):Error(y(310));oe=e,e={memoizedState:oe.memoizedState,baseState:oe.baseState,baseQueue:oe.baseQueue,queue:oe.queue,next:null},Ie===null?N.memoizedState=Ie=e:Ie=Ie.next=e}return Ie}function Or(){return{lastEffect:null,events:null,stores:null,memoCache:null}}function In(e){var a=rn;return rn+=1,Vu===null&&(Vu=[]),e=jg(Vu,e,a),a=N,(Ie===null?a.memoizedState:Ie.next)===null&&(a=a.alternate,z.H=a===null||a.memoizedState===null?Mh:Dh),e}function Er(e){if(e!==null&&typeof e=="object"){if(typeof e.then=="function")return In(e);if(e.$$typeof===v0)return;if(e.$$typeof===ut)return Fe(e)}throw Error(y(438,String(e)))}function Os(e){var a=null,t=N.updateQueue;if(t!==null&&(a=t.memoCache),a==null){var l=N.alternate;l!==null&&(l=l.updateQueue,l!==null&&(l=l.memoCache,l!=null&&(a={data:l.data.map(function(u){return u.slice()}),index:0})))}if(a==null&&(a={data:[],index:0}),t===null&&(t=Or(),N.updateQueue=t),t.memoCache=a,t=a.data[a.index],t===void 0)for(t=a.data[a.index]=Array(e),l=0;l<e;l++)t[l]=L0;return a.index++,t}function Mt(e,a){return typeof a=="function"?a(e):a}function Uf(e){var a=Ce();return Es(a,oe,e)}function Es(e,a,t){var l=e.queue;if(l===null)throw Error(y(311));l.lastRenderedReducer=t;var u=e.baseQueue,o=l.pending;if(o!==null){if(u!==null){var n=u.next;u.next=o.next,o.next=n}a.baseQueue=u=o,l.pending=null}if(o=e.baseState,u===null)e.memoizedState=o;else{a=u.next;var f=n=null,r=null,i=a,p=!1;do{var h=i.lane&-536870913;if(h!==i.lane?(V&h)===h:(kt&h)===h){var s=i.revertLane;if(s===0)r!==null&&(r=r.next={lane:0,revertLane:0,gesture:null,action:i.action,hasEagerState:i.hasEagerState,eagerState:i.eagerState,next:null}),h===jl&&(p=!0);else if((kt&s)===s){i=i.next,s===jl&&(p=!0);continue}else h={lane:0,revertLane:i.revertLane,gesture:null,action:i.action,hasEagerState:i.hasEagerState,eagerState:i.eagerState,next:null},r===null?(f=r=h,n=o):r=r.next=h,N.lanes|=s,hl|=s;h=i.action,Ql&&t(o,h),o=i.hasEagerState?i.eagerState:t(o,h)}else s={lane:h,revertLane:i.revertLane,gesture:i.gesture,action:i.action,hasEagerState:i.hasEagerState,eagerState:i.eagerState,next:null},r===null?(f=r=s,n=o):r=r.next=s,N.lanes|=h,hl|=h;i=i.next}while(i!==null&&i!==a);if(r===null?n=o:r.next=f,!ba(o,e.memoizedState)&&(Ae=!0,p&&(t=Fu,t!==null)))throw t;e.memoizedState=o,e.baseState=n,e.baseQueue=r,l.lastRenderedState=o}return u===null&&(l.lanes=0),[e.memoizedState,l.dispatch]}function zi(e){var a=Ce(),t=a.queue;if(t===null)throw Error(y(311));t.lastRenderedReducer=e;var l=t.dispatch,u=t.pending,o=a.memoizedState;if(u!==null){t.pending=null;var n=u=u.next;do o=e(o,n.action),n=n.next;while(n!==u);ba(o,a.memoizedState)||(Ae=!0),a.memoizedState=o,a.baseQueue===null&&(a.baseState=o),t.lastRenderedState=o}return[o,l]}function ah(e,a,t){var l=N,u=Ce(),o=_;if(o){if(t===void 0)throw Error(y(407));t=t()}else t=a();var n=!ba((oe||u).memoizedState,t);if(n&&(u.memoizedState=t,Ae=!0),u=u.queue,zs(uh.bind(null,l,u,e),[e]),e=u.getSnapshot!==a||n||Ie!==null&&(Ie.memoizedState.tag&1)!==0,Ju(e?9:8,{destroy:void 0},lh.bind(null,l,u,t,a),null),e){if(l.flags|=2048,ne===null)throw Error(y(349));o||(kt&127)!==0||th(l,a,t)}return t}function th(e,a,t){e.flags|=16384,e={getSnapshot:a,value:t},a=N.updateQueue,a===null?(a=Or(),N.updateQueue=a,a.stores=[e]):(t=a.stores,t===null?a.stores=[e]:t.push(e))}function lh(e,a,t,l){a.value=t,a.getSnapshot=l,oh(a)&&nh(e)}function uh(e,a,t){return t(function(){oh(a)&&nh(e)})}function oh(e){var a=e.getSnapshot;e=e.value;try{var t=a();return!ba(e,t)}catch{return!0}}function nh(e){var a=au(e,2);a!==null&&ia(a,e,2)}function bd(e){var a=ta();if(typeof e=="function"){var t=e;if(e=t(),Ql){Kt(!0);try{t()}finally{Kt(!1)}}}return a.memoizedState=a.baseState=e,a.queue={pending:null,lanes:0,dispatch:null,lastRenderedReducer:Mt,lastRenderedState:e},a}function fh(e,a,t,l){return e.baseState=t,Es(e,oe,typeof l=="function"?l:Mt)}function N1(e,a,t,l,u){if(qr(e))throw Error(y(485));if(e=a.action,e!==null){var o={payload:u,action:e,next:null,isTransition:!0,status:"pending",value:null,reason:null,listeners:[],then:function(n){o.listeners.push(n)}};z.T!==null?t(!0):o.isTransition=!1,l(o),t=a.pending,t===null?(o.next=a.pending=o,rh(a,o)):(o.next=t.next,a.pending=t.next=o)}}function rh(e,a){var t=a.action,l=a.payload,u=e.state;if(a.isTransition){var o=z.T,n={};n.types=o!==null?o.types:null,z.T=n;try{var f=t(u,l),r=z.S;r!==null&&r(n,f),Qp(e,a,f)}catch(i){Id(e,a,i)}finally{o!==null&&n.types!==null&&(o.types=n.types),z.T=o}}else try{o=t(u,l),Qp(e,a,o)}catch(i){Id(e,a,i)}}function Qp(e,a,t){t!==null&&typeof t=="object"&&typeof t.then=="function"?t.then(function(l){Kp(e,a,l)},function(l){return Id(e,a,l)}):Kp(e,a,t)}function Kp(e,a,t){a.status="fulfilled",a.value=t,ih(a),e.state=t,a=e.pending,a!==null&&(t=a.next,t===a?e.pending=null:(t=t.next,a.next=t,rh(e,t)))}function Id(e,a,t){var l=e.pending;if(e.pending=null,l!==null){l=l.next;do a.status="rejected",a.reason=t,ih(a),a=a.next;while(a!==l)}e.action=null}function ih(e){e=e.listeners;for(var a=0;a<e.length;a++)(0,e[a])()}function dh(e,a){return a}function Jp(e,a){if(_){var t=ne.formState;if(t!==null){e:{var l=N;if(_){if(ce){a:{for(var u=ce,o=Ea;u.nodeType!==8;){if(!o){u=null;break a}if(u=za(u.nextSibling),u===null){u=null;break a}}o=u.data,u=o==="F!"||o==="F"?u:null}if(u){ce=za(u.nextSibling),l=u.data==="F!";break e}}pl(l)}l=!1}l&&(a=t[0])}}return t=ta(),t.memoizedState=t.baseState=a,l={pending:null,lanes:0,dispatch:null,lastRenderedReducer:dh,lastRenderedState:a},t.queue=l,t=Ah.bind(null,N,l),l.dispatch=t,l=bd(!1),o=Ns.bind(null,N,!1,l.queue),l=ta(),u={state:a,dispatch:null,action:e,pending:null},l.queue=u,t=N1.bind(null,N,u,o,t),u.dispatch=t,l.memoizedState=e,[a,t,!1]}function Wp(e){var a=Ce();return sh(a,oe,e)}function sh(e,a,t){if(a=Es(e,a,dh)[0],e=Uf(Mt)[0],typeof a=="object"&&a!==null&&typeof a.then=="function")try{var l=In(a)}catch(n){throw n===io?Rr:n}else l=a;a=Ce();var u=a.queue,o=u.dispatch;return t!==a.memoizedState&&(N.flags|=2048,Ju(9,{destroy:void 0},_1.bind(null,u,t),null)),[l,o,e]}function _1(e,a){e.action=a}function $p(e){var a=Ce(),t=oe;if(t!==null)return sh(a,t,e);Ce(),a=a.memoizedState,t=Ce();var l=t.queue.dispatch;return t.memoizedState=e,[a,l,!1]}function Ju(e,a,t,l){return e={tag:e,create:t,deps:l,inst:a,next:null},a=N.updateQueue,a===null&&(a=Or(),N.updateQueue=a),t=a.lastEffect,t===null?a.lastEffect=e.next=e:(l=t.next,t.next=e,e.next=l,a.lastEffect=e),e}function ch(){return Ce().memoizedState}function Hf(e,a,t,l){var u=ta();N.flags|=e,u.memoizedState=Ju(1|a,{destroy:void 0},t,l===void 0?null:l)}function zr(e,a,t,l){var u=Ce();l=l===void 0?null:l;var o=u.memoizedState.inst;oe!==null&&l!==null&&ks(l,oe.memoizedState.deps)?u.memoizedState=Ju(a,o,t,l):(N.flags|=e,u.memoizedState=Ju(1|a,o,t,l))}function em(e,a){Hf(8390656,8,e,a)}function zs(e,a){zr(2048,8,e,a)}function F1(e){N.flags|=4;var a=N.updateQueue;if(a===null)a=Or(),N.updateQueue=a,a.events=[e];else{var t=a.events;t===null?a.events=[e]:t.push(e)}}function ph(e){var a=Ce().memoizedState;return F1({ref:a,nextImpl:e}),function(){if((K&2)!==0)throw Error(y(440));return a.impl.apply(void 0,arguments)}}function mh(e,a){return zr(4,2,e,a)}function gh(e,a){return zr(4,4,e,a)}function hh(e,a){if(typeof a=="function"){e=e();var t=a(e);return function(){typeof t=="function"?t():a(null)}}if(a!=null)return e=e(),a.current=e,function(){a.current=null}}function xh(e,a,t){t=t!=null?t.concat([e]):null,zr(4,4,hh.bind(null,a,e),t)}function qs(){}function Lh(e,a){var t=Ce();a=a===void 0?null:a;var l=t.memoizedState;return a!==null&&ks(a,l[1])?l[0]:(t.memoizedState=[e,a],e)}function vh(e,a){var t=Ce();a=a===void 0?null:a;var l=t.memoizedState;if(a!==null&&ks(a,l[1]))return l[0];if(l=e(),Ql){Kt(!0);try{e()}finally{Kt(!1)}}return t.memoizedState=[l,a],l}function Us(e,a,t){return t===void 0||(kt&1073741824)!==0&&(V&261930)===0?e.memoizedState=a:(e.memoizedState=t,e=sx(),N.lanes|=e,hl|=e,t)}function yh(e,a,t,l){return ba(t,a)?t:ml.current!==null?(e=Us(e,t,l),ba(e,a)||(Ae=!0),e):(kt&106)===0||(kt&1073741824)!==0&&(V&261930)===0?(Ae=!0,e.memoizedState=t):(e=sx(),N.lanes|=e,hl|=e,a)}function Ch(e,a,t,l,u){var o=J.p;J.p=o!==0&&8>o?o:8;var n=z.T,f={};f.types=n!==null?n.types:null,z.T=f,Ns(e,!1,a,t);try{var r=u(),i=z.S;if(i!==null&&i(f,r),r!==null&&typeof r=="object"&&typeof r.then=="function"){var p=q1(r,l);Zo(e,a,p,Sa(e))}else Zo(e,a,l,Sa(e))}catch(h){Zo(e,a,{then:function(){},status:"rejected",reason:h},Sa())}finally{J.p=o,n!==null&&f.types!==null&&(n.types=f.types),z.T=n}}function G1(){}function wd(e,a,t,l){if(e.tag!==5)throw Error(y(476));var u=Sh(e).queue;Ch(e,u,a,Nl,t===null?G1:function(){return bh(e),t(l)})}function Sh(e){var a=e.memoizedState;if(a!==null)return a;a={memoizedState:Nl,baseState:Nl,baseQueue:null,queue:{pending:null,lanes:0,dispatch:null,lastRenderedReducer:Mt,lastRenderedState:Nl},next:null};var t={};return a.next={memoizedState:t,baseState:t,baseQueue:null,queue:{pending:null,lanes:0,dispatch:null,lastRenderedReducer:Mt,lastRenderedState:t},next:null},e.memoizedState=a,e=e.alternate,e!==null&&(e.memoizedState=a),a}function bh(e){var a=Sh(e);a.next===null&&(a=e.alternate.memoizedState),Zo(e,a.next.queue,{},Sa())}function Hs(){return Fe(uo)}function Ih(){return Ce().memoizedState}function wh(){return Ce().memoizedState}function P1(e){for(var a=e.return;a!==null;){switch(a.tag){case 24:case 3:var t=Sa();e=ul(t);var l=ol(a,e,t);l!==null&&(ia(l,a,t),Xo(l,a,t)),a={cache:Ss()},e.payload=a;return}a=a.return}}function V1(e,a,t){var l=Sa();t={lane:l,revertLane:0,gesture:null,action:t,hasEagerState:!1,eagerState:null,next:null},qr(e)?Th(a,t):(t=vs(e,a,t,l),t!==null&&(ia(t,e,l),kh(t,a,l)))}function Ah(e,a,t){var l=Sa();Zo(e,a,t,l)}function Zo(e,a,t,l){var u={lane:l,revertLane:0,gesture:null,action:t,hasEagerState:!1,eagerState:null,next:null};if(qr(e))Th(a,u);else{var o=e.alternate;if(e.lanes===0&&(o===null||o.lanes===0)&&(o=a.lastRenderedReducer,o!==null))try{var n=a.lastRenderedState,f=o(n,t);if(u.hasEagerState=!0,u.eagerState=f,ba(f,n))return Dr(e,a,u,0),ne===null&&Mr(),!1}catch{}if(t=vs(e,a,u,l),t!==null)return ia(t,e,l),kh(t,a,l),!0}return!1}function Ns(e,a,t,l){if(l={lane:2,revertLane:Ks(),gesture:null,action:l,hasEagerState:!1,eagerState:null,next:null},qr(e)){if(a)throw Error(y(479))}else a=vs(e,t,l,2),a!==null&&ia(a,e,2)}function qr(e){var a=e.alternate;return e===N||a!==null&&a===N}function Th(e,a){Pu=rr=!0;var t=e.pending;t===null?a.next=a:(a.next=t.next,t.next=a),e.pending=a}function kh(e,a,t){if((t&4194048)!==0){var l=a.lanes;l&=e.pendingLanes,t|=l,a.lanes=t,cg(e,t)}}var dr={readContext:Fe,use:Er,useCallback:ve,useContext:ve,useEffect:ve,useImperativeHandle:ve,useLayoutEffect:ve,useInsertionEffect:ve,useMemo:ve,useReducer:ve,useRef:ve,useState:ve,useDebugValue:ve,useDeferredValue:ve,useTransition:ve,useSyncExternalStore:ve,useId:ve,useHostTransitionStatus:ve,useFormState:ve,useActionState:ve,useOptimistic:ve,useMemoCache:ve,useCacheRefresh:ve,useEffectEvent:ve},Mh={readContext:Fe,use:Er,useCallback:function(e,a){return ta().memoizedState=[e,a===void 0?null:a],e},useContext:Fe,useEffect:em,useImperativeHandle:function(e,a,t){t=t!=null?t.concat([e]):null,Hf(4194308,4,hh.bind(null,a,e),t)},useLayoutEffect:function(e,a){return Hf(4194308,4,e,a)},useInsertionEffect:function(e,a){Hf(4,2,e,a)},useMemo:function(e,a){var t=ta();a=a===void 0?null:a;var l=e();if(Ql){Kt(!0);try{e()}finally{Kt(!1)}}return t.memoizedState=[l,a],l},useReducer:function(e,a,t){var l=ta();if(t!==void 0){var u=t(a);if(Ql){Kt(!0);try{t(a)}finally{Kt(!1)}}}else u=a;return l.memoizedState=l.baseState=u,e={pending:null,lanes:0,dispatch:null,lastRenderedReducer:e,lastRenderedState:u},l.queue=e,e=e.dispatch=V1.bind(null,N,e),[l.memoizedState,e]},useRef:function(e){var a=ta();return e={current:e},a.memoizedState=e},useState:function(e){e=bd(e);var a=e.queue,t=Ah.bind(null,N,a);return a.dispatch=t,[e.memoizedState,t]},useDebugValue:qs,useDeferredValue:function(e,a){var t=ta();return Us(t,e,a)},useTransition:function(){var e=bd(!1);return e=Ch.bind(null,N,e.queue,!0,!1),ta().memoizedState=e,[!1,e]},useSyncExternalStore:function(e,a,t){var l=N,u=ta();if(_){if(t===void 0)throw Error(y(407));t=t()}else{if(t=a(),ne===null)throw Error(y(349));(V&127)!==0||th(l,a,t)}u.memoizedState=t;var o={value:t,getSnapshot:a};return u.queue=o,em(uh.bind(null,l,o,e),[e]),l.flags|=2048,Ju(9,{destroy:void 0},lh.bind(null,l,o,t,a),null),t},useId:function(){var e=ta(),a=ne.identifierPrefix;if(_){var t=ft,l=nt;t=(l&~(1<<32-Ca(l)-1)).toString(32)+t,a="_"+a+"R_"+t,t=ir++,0<t&&(a+="H"+t.toString(32)),a+="_"}else t=U1++,a="_"+a+"r_"+t.toString(32)+"_";return e.memoizedState=a},useHostTransitionStatus:Hs,useFormState:Jp,useActionState:Jp,useOptimistic:function(e){var a=ta();a.memoizedState=a.baseState=e;var t={pending:null,lanes:0,dispatch:null,lastRenderedReducer:null,lastRenderedState:null};return a.queue=t,a=Ns.bind(null,N,!0,t),t.dispatch=a,[e,a]},useMemoCache:Os,useCacheRefresh:function(){return ta().memoizedState=P1.bind(null,N)},useEffectEvent:function(e){var a=ta(),t={impl:e};return a.memoizedState=t,function(){if((K&2)!==0)throw Error(y(440));return t.impl.apply(void 0,arguments)}}},Dh={readContext:Fe,use:Er,useCallback:Lh,useContext:Fe,useEffect:zs,useImperativeHandle:xh,useInsertionEffect:mh,useLayoutEffect:gh,useMemo:vh,useReducer:Uf,useRef:ch,useState:function(){return Uf(Mt)},useDebugValue:qs,useDeferredValue:function(e,a){var t=Ce();return yh(t,oe.memoizedState,e,a)},useTransition:function(){var e=Uf(Mt)[0],a=Ce().memoizedState;return[typeof e=="boolean"?e:In(e),a]},useSyncExternalStore:ah,useId:Ih,useHostTransitionStatus:Hs,useFormState:Wp,useActionState:Wp,useOptimistic:function(e,a){var t=Ce();return fh(t,oe,e,a)},useMemoCache:Os,useCacheRefresh:wh,useEffectEvent:ph},X1={readContext:Fe,use:Er,useCallback:Lh,useContext:Fe,useEffect:zs,useImperativeHandle:xh,useInsertionEffect:mh,useLayoutEffect:gh,useMemo:vh,useReducer:zi,useRef:ch,useState:function(){return zi(Mt)},useDebugValue:qs,useDeferredValue:function(e,a){var t=Ce();return oe===null?Us(t,e,a):yh(t,oe.memoizedState,e,a)},useTransition:function(){var e=zi(Mt)[0],a=Ce().memoizedState;return[typeof e=="boolean"?e:In(e),a]},useSyncExternalStore:ah,useId:Ih,useHostTransitionStatus:Hs,useFormState:$p,useActionState:$p,useOptimistic:function(e,a){var t=Ce();return oe!==null?fh(t,oe,e,a):(t.baseState=e,[e,t.queue.dispatch])},useMemoCache:Os,useCacheRefresh:wh,useEffectEvent:ph};function qi(e,a,t,l){a=e.memoizedState,t=t(l,a),t=t==null?a:fe({},a,t),e.memoizedState=t,e.lanes===0&&(e.updateQueue.baseState=t)}var Ad={enqueueSetState:function(e,a,t){e=e._reactInternals;var l=Sa(),u=ul(l);u.payload=a,t!=null&&(u.callback=t),a=ol(e,u,l),a!==null&&(ia(a,e,l),Xo(a,e,l))},enqueueReplaceState:function(e,a,t){e=e._reactInternals;var l=Sa(),u=ul(l);u.tag=1,u.payload=a,t!=null&&(u.callback=t),a=ol(e,u,l),a!==null&&(ia(a,e,l),Xo(a,e,l))},enqueueForceUpdate:function(e,a){e=e._reactInternals;var t=Sa(),l=ul(t);l.tag=2,a!=null&&(l.callback=a),a=ol(e,l,t),a!==null&&(ia(a,e,t),Xo(a,e,t))}};function am(e,a,t,l,u,o,n){return e=e.stateNode,typeof e.shouldComponentUpdate=="function"?e.shouldComponentUpdate(l,o,n):a.prototype&&a.prototype.isPureReactComponent?!ln(t,l)||!ln(u,o):!0}function tm(e,a,t,l){e=a.state,typeof a.componentWillReceiveProps=="function"&&a.componentWillReceiveProps(t,l),typeof a.UNSAFE_componentWillReceiveProps=="function"&&a.UNSAFE_componentWillReceiveProps(t,l),a.state!==e&&Ad.enqueueReplaceState(a,a.state,null)}function Kl(e,a){var t=a;if("ref"in a){t={};for(var l in a)l!=="ref"&&(t[l]=a[l])}if(e=e.defaultProps){t===a&&(t=fe({},t));for(var u in e)t[u]===void 0&&(t[u]=e[u])}return t}function Bh(e){er(e)}function Rh(e){console.error(e)}function Oh(e){er(e)}function sr(e,a){try{var t=e.onUncaughtError;t(a.value,{componentStack:a.stack})}catch(l){setTimeout(function(){throw l})}}function lm(e,a,t){try{var l=e.onCaughtError;l(t.value,{componentStack:t.stack,errorBoundary:a.tag===1?a.stateNode:null})}catch(u){setTimeout(function(){throw u})}}function Td(e,a,t){return t=ul(t),t.tag=3,t.payload={element:null},t.callback=function(){sr(e,a)},t}function Eh(e){return e=ul(e),e.tag=3,e}function zh(e,a,t,l){var u=t.type.getDerivedStateFromError;if(typeof u=="function"){var o=l.value;e.payload=function(){return u(o)},e.callback=function(){lm(a,t,l)}}var n=t.stateNode;n!==null&&typeof n.componentDidCatch=="function"&&(e.callback=function(){lm(a,t,l),typeof u!="function"&&(rl===null?rl=new Set([this]):rl.add(this));var f=l.stack;this.componentDidCatch(l.value,{componentStack:f!==null?f:""})})}function Y1(e,a,t,l,u){if(t.flags|=32768,l!==null&&typeof l=="object"&&typeof l.then=="function"){if(a=t.alternate,a!==null&&Xl(a,t,u,!0),t=Xe.current,t!==null){switch(t.tag){case 31:case 13:case 19:return Qe===null?vr():t.alternate===null&&ye===0&&(ye=3),t.flags&=-257,t.flags|=65536,t.lanes=u,l===or?t.flags|=16384:(a=t.updateQueue,a===null?t.updateQueue=new Set([l]):a.add(l),Pi(e,l,u)),!1;case 22:return t.flags|=65536,l===or?t.flags|=16384:(a=t.updateQueue,a===null?(a={transitions:null,markerInstances:null,retryQueue:new Set([l])},t.updateQueue=a):(t=a.retryQueue,t===null?a.retryQueue=new Set([l]):t.add(l)),Pi(e,l,u)),!1}throw Error(y(435,t.tag))}return Pi(e,l,u),vr(),!1}if(_)return a=Xe.current,a!==null?((a.flags&65536)===0&&(a.flags|=256),a.flags|=65536,a.lanes=u,l!==gd&&(e=Error(y(422),{cause:l}),on(Oa(e,t)))):(l!==gd&&(a=Error(y(423),{cause:l}),on(Oa(a,t))),e=e.current.alternate,e.flags|=65536,u&=-u,e.lanes|=u,l=Oa(l,t),u=Td(e.stateNode,l,u),Ei(e,u),ye!==4&&(ye=2)),!1;var o=Error(y(520),{cause:l});if(o=Oa(o,t),Wo===null?Wo=[o]:Wo.push(o),ye!==4&&(ye=2),a===null)return!0;l=Oa(l,t),t=a;do{switch(t.tag){case 3:return t.flags|=65536,e=u&-u,t.lanes|=e,e=Td(t.stateNode,l,e),Ei(t,e),!1;case 1:if(a=t.type,o=t.stateNode,(t.flags&128)===0&&(typeof a.getDerivedStateFromError=="function"||o!==null&&typeof o.componentDidCatch=="function"&&(rl===null||!rl.has(o))))return t.flags|=65536,u&=-u,t.lanes|=u,u=Eh(u),zh(u,e,t,l),Ei(t,u),!1;break;case 22:if(t.memoizedState!==null)return t.flags|=65536,!1}t=t.return}while(t!==null);return!1}var _s=Error(y(461)),Ae=!1;function ke(e,a,t,l){a.child=e===null?Qg(a,null,t,l):Zl(a,e.child,t,l)}function um(e,a,t,l,u){t=t.render;var o=a.ref;if("ref"in l){var n={};for(var f in l)f!=="ref"&&(n[f]=l[f])}else n=l;return Yl(a),l=Ms(e,a,t,n,o,u),f=Ds(),e!==null&&!Ae?(Bs(e,a,u),Dt(e,a,u)):(_&&f&&Br(a),a.flags|=1,ke(e,a,l,u),a.child)}function om(e,a,t,l,u){if(e===null){var o=t.type;return typeof o=="function"&&!ys(o)&&o.defaultProps===void 0&&t.compare===null?(a.tag=15,a.type=o,qh(e,a,o,l,u)):(e=Ef(t.type,null,l,a,a.mode,u),e.ref=a.ref,e.return=a,a.child=e)}if(o=e.child,!Gs(e,u)){var n=o.memoizedProps;if(t=t.compare,t=t!==null?t:ln,t(n,l)&&e.ref===a.ref)return Dt(e,a,u)}return a.flags|=1,e=It(o,l),e.ref=a.ref,e.return=a,a.child=e}function qh(e,a,t,l,u){if(e!==null){var o=e.memoizedProps;if(ln(o,l)&&e.ref===a.ref)if(Ae=!1,a.pendingProps=l=o,Gs(e,u))(e.flags&131072)!==0&&(Ae=!0);else return a.lanes=e.lanes,Dt(e,a,u)}return kd(e,a,t,l,u)}function Uh(e,a,t,l){var u=l.children,o=e!==null?e.memoizedState:null;if(e===null&&a.stateNode===null&&(a.stateNode={_visibility:1,_pendingMarkers:null,_retryCache:null,_transitions:null}),l.mode==="hidden"){if((a.flags&128)!==0){if(o=o!==null?o.baseLanes|t:t,e!==null){for(l=a.child=e.child,u=0;l!==null;)u=u|l.lanes|l.childLanes,l=l.sibling;l=u&~o}else l=0,a.child=null;return nm(e,a,o,t,l)}if((t&536870912)!==0)a.memoizedState={baseLanes:0,cachePool:null},e!==null&&qf(a,o!==null?o.cachePool:null),o!==null?Zp(a,o):Cd(),Wg(a);else return l=a.lanes=536870912,nm(e,a,o!==null?o.baseLanes|t:t,t,l)}else o!==null?(qf(a,o.cachePool),Zp(a,o),fl(),a.memoizedState=null):(e!==null&&qf(a,null),Cd(),fl());return ke(e,a,u,t),a.child}function Qo(e,a){return e!==null&&e.tag===22||a.stateNode!==null||(a.stateNode={_visibility:1,_pendingMarkers:null,_retryCache:null,_transitions:null}),a.sibling}function nm(e,a,t,l,u){var o=bs();return o=o===null?null:{parent:we._currentValue,pool:o},a.memoizedState={baseLanes:t,cachePool:o},e!==null&&qf(a,null),Cd(),Wg(a),e!==null&&Xl(e,a,l,!0),a.childLanes=u,null}function Nf(e,a){return a=Ur({mode:a.mode,children:a.children},e.mode),a.ref=e.ref,e.child=a,a.return=e,a}function fm(e,a,t){return Zl(a,e.child,null,t),e=Nf(a,a.pendingProps),e.flags|=2,ha(a),a.memoizedState=null,e}function j1(e,a,t){var l=a.pendingProps,u=(a.flags&128)!==0;if(a.flags&=-129,e===null){if(_){if(l.mode==="hidden")return e=Nf(a,l),a.lanes=536870912,e.memoizedState={baseLanes:0,cachePool:null},Qo(null,e);if(Sd(a),(e=ce)?(e=Ux(e,Ea),e=e!==null&&e.data==="&"?e:null,e!==null&&(a.memoizedState={dehydrated:e,treeContext:cl!==null?{id:nt,overflow:ft}:null,retryLane:536870912,hydrationErrors:null},t=Gg(e),t.return=a,a.child=t,Ue=a,ce=null)):e=null,e===null)throw pl(a);return a.lanes=536870912,null}return Nf(a,l)}var o=e.memoizedState;if(o!==null){var n=o.dehydrated;if(Sd(a),u)if(a.flags&256)a.flags&=-257,a=fm(e,a,t);else if(a.memoizedState!==null)a.child=e.child,a.flags|=128,a=null;else throw Error(y(558));else if(Ae||Xl(e,a,t,!1),u=(t&e.childLanes)!==0,Ae||u){if(ml.current===null){if(l=ne,l!==null&&(n=pg(l,t),n!==0&&n!==o.retryLane))throw o.retryLane=n,au(e,n),ia(l,e,n),_s;vr()}a=fm(e,a,t)}else e=o.treeContext,ce=za(n.nextSibling),Ue=a,_=!0,ll=null,Ea=!1,e!==null&&Vg(a,e),a=Nf(a,l),a.flags|=134221824;return a}return e=It(e.child,{mode:l.mode,children:l.children}),e.ref=a.ref,a.child=e,e.return=a,e}function bu(e,a){var t=a.ref;if(t===null)e!==null&&e.ref!==null&&(a.flags|=4194816);else{if(typeof t!="function"&&typeof t!="object")throw Error(y(284));(e===null||e.ref!==t)&&(a.flags|=4194816)}}function kd(e,a,t,l,u){return Yl(a),t=Ms(e,a,t,l,void 0,u),l=Ds(),e!==null&&!Ae?(Bs(e,a,u),Dt(e,a,u)):(_&&l&&Br(a),a.flags|=1,ke(e,a,t,u),a.child)}function rm(e,a,t,l,u,o){return Yl(a),a.updateQueue=null,t=eh(a,l,t,u),$g(e),l=Ds(),e!==null&&!Ae?(Bs(e,a,o),Dt(e,a,o)):(_&&l&&Br(a),a.flags|=1,ke(e,a,t,o),a.child)}function im(e,a,t,l,u){if(Yl(a),a.stateNode===null){var o=Eu,n=t.contextType;typeof n=="object"&&n!==null&&(o=Fe(n)),o=new t(l,o),a.memoizedState=o.state!==null&&o.state!==void 0?o.state:null,o.updater=Ad,a.stateNode=o,o._reactInternals=a,o=a.stateNode,o.props=l,o.state=a.memoizedState,o.refs={},ws(a),n=t.contextType,o.context=typeof n=="object"&&n!==null?Fe(n):Eu,o.state=a.memoizedState,n=t.getDerivedStateFromProps,typeof n=="function"&&(qi(a,t,n,l),o.state=a.memoizedState),typeof t.getDerivedStateFromProps=="function"||typeof o.getSnapshotBeforeUpdate=="function"||typeof o.UNSAFE_componentWillMount!="function"&&typeof o.componentWillMount!="function"||(n=o.state,typeof o.componentWillMount=="function"&&o.componentWillMount(),typeof o.UNSAFE_componentWillMount=="function"&&o.UNSAFE_componentWillMount(),n!==o.state&&Ad.enqueueReplaceState(o,o.state,null),jo(a,l,o,u),Yo(),o.state=a.memoizedState),typeof o.componentDidMount=="function"&&(a.flags|=4194308),l=!0}else if(e===null){o=a.stateNode;var f=a.memoizedProps,r=Kl(t,f);o.props=r;var i=o.context,p=t.contextType;n=Eu,typeof p=="object"&&p!==null&&(n=Fe(p));var h=t.getDerivedStateFromProps;p=typeof h=="function"||typeof o.getSnapshotBeforeUpdate=="function",f=a.pendingProps!==f,p||typeof o.UNSAFE_componentWillReceiveProps!="function"&&typeof o.componentWillReceiveProps!="function"||(f||i!==n)&&tm(a,o,l,n),Zt=!1;var s=a.memoizedState;o.state=s,jo(a,l,o,u),Yo(),i=a.memoizedState,f||s!==i||Zt?(typeof h=="function"&&(qi(a,t,h,l),i=a.memoizedState),(r=Zt||am(a,t,r,l,s,i,n))?(p||typeof o.UNSAFE_componentWillMount!="function"&&typeof o.componentWillMount!="function"||(typeof o.componentWillMount=="function"&&o.componentWillMount(),typeof o.UNSAFE_componentWillMount=="function"&&o.UNSAFE_componentWillMount()),typeof o.componentDidMount=="function"&&(a.flags|=4194308)):(typeof o.componentDidMount=="function"&&(a.flags|=4194308),a.memoizedProps=l,a.memoizedState=i),o.props=l,o.state=i,o.context=n,l=r):(typeof o.componentDidMount=="function"&&(a.flags|=4194308),l=!1)}else{o=a.stateNode,vd(e,a),n=a.memoizedProps,p=Kl(t,n),o.props=p,h=a.pendingProps,s=o.context,i=t.contextType,r=Eu,typeof i=="object"&&i!==null&&(r=Fe(i)),f=t.getDerivedStateFromProps,(i=typeof f=="function"||typeof o.getSnapshotBeforeUpdate=="function")||typeof o.UNSAFE_componentWillReceiveProps!="function"&&typeof o.componentWillReceiveProps!="function"||(n!==h||s!==r)&&tm(a,o,l,r),Zt=!1,s=a.memoizedState,o.state=s,jo(a,l,o,u),Yo();var c=a.memoizedState;n!==h||s!==c||Zt||e!==null&&e.dependencies!==null&&ur(e.dependencies)?(typeof f=="function"&&(qi(a,t,f,l),c=a.memoizedState),(p=Zt||am(a,t,p,l,s,c,r)||e!==null&&e.dependencies!==null&&ur(e.dependencies))?(i||typeof o.UNSAFE_componentWillUpdate!="function"&&typeof o.componentWillUpdate!="function"||(typeof o.componentWillUpdate=="function"&&o.componentWillUpdate(l,c,r),typeof o.UNSAFE_componentWillUpdate=="function"&&o.UNSAFE_componentWillUpdate(l,c,r)),typeof o.componentDidUpdate=="function"&&(a.flags|=4),typeof o.getSnapshotBeforeUpdate=="function"&&(a.flags|=1024)):(typeof o.componentDidUpdate!="function"||n===e.memoizedProps&&s===e.memoizedState||(a.flags|=4),typeof o.getSnapshotBeforeUpdate!="function"||n===e.memoizedProps&&s===e.memoizedState||(a.flags|=1024),a.memoizedProps=l,a.memoizedState=c),o.props=l,o.state=c,o.context=r,l=p):(typeof o.componentDidUpdate!="function"||n===e.memoizedProps&&s===e.memoizedState||(a.flags|=4),typeof o.getSnapshotBeforeUpdate!="function"||n===e.memoizedProps&&s===e.memoizedState||(a.flags|=1024),l=!1)}return o=l,bu(e,a),l=(a.flags&128)!==0,o||l?(o=a.stateNode,t=l&&typeof t.getDerivedStateFromError!="function"?null:o.render(),a.flags|=1,e!==null&&l?(a.child=Zl(a,e.child,null,u),a.child=Zl(a,null,t,u)):ke(e,a,t,u),a.memoizedState=o.state,e=a.child):e=Dt(e,a,u),e}function dm(e,a,t,l){return Vl(),a.flags|=256,ke(e,a,t,l),a.child}var Md={dehydrated:null,treeContext:null,retryLane:0,hydrationErrors:null};function Dd(e){return{baseLanes:e,cachePool:Yg()}}function Bd(e,a,t){return e=e!==null?e.childLanes&~t:0,a&&(e|=La),e}function Hh(e,a,t){var l=a.pendingProps,u=!1,o=(a.flags&128)!==0,n;if((n=o)||(n=e!==null&&e.memoizedState===null?!1:(Pe.current&2)!==0),n&&(u=!0,a.flags&=-129),n=(a.flags&32)!==0,a.flags&=-33,e===null){if(_){if(u?nl(a):fl(),(e=ce)?(e=Ux(e,Ea),e=e!==null&&e.data!=="&"?e:null,e!==null&&(a.memoizedState={dehydrated:e,treeContext:cl!==null?{id:nt,overflow:ft}:null,retryLane:536870912,hydrationErrors:null},t=Gg(e),t.return=a,a.child=t,Ue=a,ce=null)):e=null,e===null)throw pl(a);return ec(e)?a.lanes=32:a.lanes=536870912,null}return o=l.children,l=l.fallback,u?(fl(),u=a.mode,o=Ur({mode:"hidden",children:o},u),l=_l(l,u,t,null),o.return=a,l.return=a,o.sibling=l,a.child=o,l=a.child,l.memoizedState=Dd(t),l.childLanes=Bd(e,n,t),a.memoizedState=Md,Qo(null,l)):(nl(a),Fs(a,o))}var f=e.memoizedState;if(f!==null){var r=f.dehydrated;if(r!==null)return Z1(e,a,o,n,l,r,f,t)}return u?(fl(),u=l.fallback,o=a.mode,f=e.child,r=f.sibling,l=It(f,{mode:"hidden",children:l.children}),l.subtreeFlags=f.subtreeFlags&1206910976,r!==null?u=It(r,u):(u=_l(u,o,t,null),u.flags|=2),u.return=a,l.return=a,l.sibling=u,a.child=l,Qo(null,l),l=a.child,u=e.child.memoizedState,u===null?u=Dd(t):(o=u.cachePool,o!==null?(f=we._currentValue,o=o.parent!==f?{parent:f,pool:f}:o):o=Yg(),u={baseLanes:u.baseLanes|t,cachePool:o}),l.memoizedState=u,l.childLanes=Bd(e,n,t),a.memoizedState=Md,Qo(e.child,l)):(nl(a),t=e.child,e=t.sibling,t=It(t,{mode:"visible",children:l.children}),t.return=a,t.sibling=null,e!==null&&(n=a.deletions,n===null?(a.deletions=[e],a.flags|=16):n.push(e)),a.child=t,a.memoizedState=null,t)}function Fs(e,a){return a=Ur({mode:"visible",children:a},e.mode),a.return=e,e.child=a}function Ur(e,a){return e=ra(22,e,null,a),e.lanes=0,e}function yf(e,a,t){return Zl(a,e.child,null,t),e=Fs(a,a.pendingProps.children),e.flags|=2,a.memoizedState=null,e}function Z1(e,a,t,l,u,o,n,f){if(t)return a.flags&256?(nl(a),a.flags&=-257,yf(e,a,f)):a.memoizedState!==null?(fl(),a.child=e.child,a.flags|=128,null):(fl(),o=u.fallback,n=a.mode,u=Ur({mode:"visible",children:u.children},n),o=_l(o,n,f,null),o.flags|=2,u.return=a,o.return=a,u.sibling=o,a.child=u,Zl(a,e.child,null,f),u=a.child,u.memoizedState=Dd(f),u.childLanes=Bd(e,l,f),a.memoizedState=Md,Qo(null,u));if(nl(a),ec(o)){if(l=o.nextSibling&&o.nextSibling.dataset,l)var r=l.dgst;return l=r,l!==""&&(u=Error(y(419)),u.stack="",u.digest=l,on({value:u,source:null,stack:null})),yf(e,a,f)}if(Ae||Xl(e,a,f,!1),l=(f&e.childLanes)!==0,Ae||l){if(ml.current!==null)return yf(e,a,f);if(l=ne,l!==null&&(u=pg(l,f),u!==0&&u!==n.retryLane))throw n.retryLane=u,au(e,u),ia(l,e,u),_s;return ts(o)||vr(),yf(e,a,f)}return ts(o)?(a.flags|=192,a.child=e.child,null):(e=n.treeContext,ce=za(o.nextSibling),Ue=a,_=!0,ll=null,Ea=!1,e!==null&&Vg(a,e),a=Fs(a,u.children),a.flags|=134221824,a)}function sm(e,a,t){e.lanes|=a;var l=e.alternate;l!==null&&(l.lanes|=a),zf(e.return,a,t)}function cm(e){for(var a=null;e!==null;){var t=e.alternate;t!==null&&fr(t)===null&&(a=e),e=e.sibling}return a}function Cf(e,a,t,l,u,o){var n=e.memoizedState;n===null?e.memoizedState={isBackwards:a,rendering:null,renderingStartTime:0,last:l,tail:t,tailMode:u,treeForkCount:o}:(n.isBackwards=a,n.rendering=null,n.renderingStartTime=0,n.last=l,n.tail=t,n.tailMode=u,n.treeForkCount=o)}function Ui(e){var a=e.child;for(e.child=null;a!==null;){var t=a.sibling;a.sibling=e.child,e.child=a,a=t}}function Rd(e,a,t){var l=a.pendingProps,u=l.revealOrder,o=l.tail;l=l.children;var n=Pe.current;if(a.flags&128)return fn(a,n),null;var f=(n&2)!==0;if(f?(n=n&1|2,a.flags|=128):n&=1,fn(a,n),u==="backwards"&&e!==null?(Ui(e),ke(e,a,l,t),Ui(e)):ke(e,a,l,t),l=_?un:0,!f&&e!==null&&(e.flags&128)!==0)e:for(e=a.child;e!==null;){if(e.tag===13)e.memoizedState!==null&&sm(e,t,a);else if(e.tag===19)sm(e,t,a);else if(e.child!==null){e.child.return=e,e=e.child;continue}if(e===a)break e;for(;e.sibling===null;){if(e.return===null||e.return===a)break e;e=e.return}e.sibling.return=e.return,e=e.sibling}switch(u){case"backwards":t=cm(a.child),t===null?(u=a.child,a.child=null):(u=t.sibling,t.sibling=null,Ui(a)),Cf(a,!0,u,null,o,l);break;case"unstable_legacy-backwards":for(t=null,u=a.child,a.child=null;u!==null;){if(e=u.alternate,e!==null&&fr(e)===null){a.child=u;break}e=u.sibling,u.sibling=t,t=u,u=e}Cf(a,!0,t,null,o,l);break;case"together":Cf(a,!1,null,null,void 0,l);break;case"independent":a.memoizedState=null;break;default:t=cm(a.child),t===null?(u=a.child,a.child=null):(u=t.sibling,t.sibling=null),Cf(a,!1,u,t,o,l)}return a.child}function pm(e,a,t){var l=a.pendingProps;return Wt(a,a.type,l.value),ke(e,a,l.children,t),a.child}function Dt(e,a,t){if(e!==null&&(a.dependencies=e.dependencies),hl|=a.lanes,(t&a.childLanes)===0)if(e!==null){if(Xl(e,a,t,!1),(t&a.childLanes)===0)return null}else return null;if(e!==null&&a.child!==e.child)throw Error(y(153));if(a.child!==null){for(e=a.child,t=It(e,e.pendingProps),a.child=t,t.return=a;e.sibling!==null;)e=e.sibling,t=t.sibling=It(e,e.pendingProps),t.return=a;t.sibling=null}return a.child}function Gs(e,a){return(e.lanes&a)!==0?!0:(e=e.dependencies,!!(e!==null&&ur(e)))}function Q1(e,a,t){switch(a.tag){case 3:Kf(a,a.stateNode.containerInfo),Wt(a,we,e.memoizedState.cache),Vl();break;case 27:case 5:od(a);break;case 4:Kf(a,a.stateNode.containerInfo);break;case 10:Wt(a,a.type,a.memoizedProps.value);break;case 31:if(a.memoizedState!==null)return a.flags|=128,Sd(a),null;break;case 13:var l=a.memoizedState;if(l!==null){if(l.dehydrated!==null)return nl(a),a.flags|=128,null;l=Xl(e,a,t,!1);var u=a.child.childLanes;return l||(t&u)!==0?Hh(e,a,t):(nl(a),e=Dt(e,a,t),e!==null?e.sibling:null)}nl(a);break;case 19:if(a.flags&128)return Rd(e,a,t);if(u=(e.flags&128)!==0,l=(t&a.childLanes)!==0,l||(Xl(e,a,t,!1),l=(t&a.childLanes)!==0),u){if(l)return Rd(e,a,t);a.flags|=128}if(u=a.memoizedState,u!==null&&(u.rendering=null,u.tail=null,u.lastEffect=null),fn(a,Pe.current),l)break;return null;case 22:return a.lanes=0,Uh(e,a,t,a.pendingProps);case 24:Wt(a,we,e.memoizedState.cache)}return Dt(e,a,t)}function Nh(e,a,t){if(e!==null)if(e.memoizedProps!==a.pendingProps)Ae=!0;else{if(!Gs(e,t)&&(a.flags&128)===0)return Ae=!1,Q1(e,a,t);Ae=(e.flags&131072)!==0}else Ae=!1,_&&(a.flags&1048576)!==0&&Pg(a,un,a.index);switch(a.lanes=0,a.tag){case 16:e:{var l=a.pendingProps;if(e=zl(a.elementType),a.type=e,typeof e=="function")ys(e)?(l=Kl(e,l),a.tag=1,a=im(null,a,e,l,t)):(a.tag=0,a=kd(null,a,e,l,t));else{if(e!=null){var u=e.$$typeof;if(u===fs){a.tag=11,a=um(null,a,e,l,t);break e}else if(u===rs){a.tag=14,a=om(null,a,e,l,t);break e}else if(u===ut){a.tag=10,a.type=e,a=pm(null,a,t);break e}}throw a=ld(e)||e,Error(y(306,a,""))}}return a;case 0:return kd(e,a,a.type,a.pendingProps,t);case 1:return l=a.type,u=Kl(l,a.pendingProps),im(e,a,l,u,t);case 3:e:{if(Kf(a,a.stateNode.containerInfo),e===null)throw Error(y(387));l=a.pendingProps;var o=a.memoizedState;u=o.element,vd(e,a),jo(a,l,null,t);var n=a.memoizedState;if(l=n.cache,Wt(a,we,l),l!==o.cache&&xd(a,[we],t,!0),Yo(),l=n.element,o.isDehydrated)if(o={element:l,isDehydrated:!1,cache:n.cache},a.updateQueue.baseState=o,a.memoizedState=o,a.flags&256){a=dm(e,a,l,t);break e}else if(l!==u){u=Oa(Error(y(424)),a),on(u),a=dm(e,a,l,t);break e}else for(e=a.stateNode.containerInfo,e.nodeType===9?e=e.body:e=e.nodeName==="HTML"?e.ownerDocument.body:e,ce=za(e.firstChild),Ue=a,_=!0,ll=null,Ea=!0,t=Qg(a,null,l,t),a.child=t;t;)t.flags=t.flags&-3|134221824,t=t.sibling;else{if(Vl(),l===u){a=Dt(e,a,t);break e}ke(e,a,l,t)}a=a.child}return a;case 26:return bu(e,a),e===null?(t=_m(a.type,null,a.pendingProps,null))?a.memoizedState=t:_||(a.stateNode=kx(a.type,a.pendingProps,tl.current,a)):a.memoizedState=_m(a.type,e.memoizedProps,a.pendingProps,e.memoizedState),null;case 27:return od(a),e===null&&_&&(l=a.stateNode=Hx(a.type,a.pendingProps,tl.current),Ue=a,Ea=!0,u=ce,Ll(a.type)?(ls=u,ce=za(l.firstChild)):ce=u),ke(e,a,a.pendingProps.children,t),bu(e,a),e===null&&(a.flags|=4194304),a.child;case 5:return e===null&&_&&((u=l=ce)&&(l=Fv(l,a.type,a.pendingProps,Ea),l!==null?(a.stateNode=l,Ue=a,ce=za(l.firstChild),Ea=!1,u=!0):u=!1),u||pl(a)),od(a),u=a.type,o=a.pendingProps,n=e!==null?e.memoizedProps:null,l=o.children,$d(u,o)?l=null:n!==null&&$d(u,n)&&(a.flags|=32),a.memoizedState!==null&&(u=Ms(e,a,H1,null,null,t),uo._currentValue=u),bu(e,a),ke(e,a,l,t),a.child;case 6:return e===null&&_&&((e=t=ce)&&(t=Gv(t,a.pendingProps,Ea),t!==null?(a.stateNode=t,Ue=a,ce=null,e=!0):e=!1),e||pl(a)),null;case 13:return Hh(e,a,t);case 4:return Kf(a,a.stateNode.containerInfo),l=a.pendingProps,e===null?a.child=Zl(a,null,l,t):ke(e,a,l,t),a.child;case 11:return um(e,a,a.type,a.pendingProps,t);case 7:return l=a.pendingProps,bu(e,a),ke(e,a,l,t),a.child;case 8:return ke(e,a,a.pendingProps.children,t),a.child;case 12:return ke(e,a,a.pendingProps.children,t),a.child;case 10:return pm(e,a,t);case 9:return u=a.type._context,l=a.pendingProps.children,Yl(a),u=Fe(u),l=l(u),a.flags|=1,ke(e,a,l,t),a.child;case 14:return om(e,a,a.type,a.pendingProps,t);case 15:return qh(e,a,a.type,a.pendingProps,t);case 19:return Rd(e,a,t);case 31:return j1(e,a,t);case 22:return Uh(e,a,t,a.pendingProps);case 24:return Yl(a),l=Fe(we),e===null?(u=bs(),u===null&&(u=ne,o=Ss(),u.pooledCache=o,o.refCount++,o!==null&&(u.pooledCacheLanes|=t),u=o),a.memoizedState={parent:l,cache:u},ws(a),Wt(a,we,u)):((e.lanes&t)!==0&&(vd(e,a),jo(a,null,null,t),Yo()),u=e.memoizedState,o=a.memoizedState,u.parent!==l?(u={parent:l,cache:l},a.memoizedState=u,a.lanes===0&&(a.memoizedState=a.updateQueue.baseState=u),Wt(a,we,l)):(l=o.cache,Wt(a,we,l),l!==u.cache&&xd(a,[we],t,!0))),ke(e,a,a.pendingProps.children,t),a.child;case 30:return a.stateNode===null&&(a.stateNode={autoName:null,paired:null,clones:null,ref:null}),l=a.pendingProps,l.name!=null&&l.name!=="auto"?a.flags|=e===null?18882560:18874368:_&&Br(a),e!==null&&e.memoizedProps.name!==l.name?a.flags|=4194816:bu(e,a),ke(e,a,l.children,t),a.child;case 29:throw a.pendingProps}throw Error(y(156,a.tag))}function Ct(e){e.flags|=4}function Hi(e,a,t,l,u){var o;if((o=(e.mode&32)!==0)&&(o=t===null?Pm(a,l):Pm(a,l)&&(l.src!==t.src||l.srcSet!==t.srcSet)),o){if(e.flags|=16777216,(u&335544128)===u)if(e.stateNode.complete)e.flags|=8192;else if(mx())e.flags|=8192;else throw Gl=or,Is}else e.flags&=-16777217}function mm(e,a){if(a.type!=="stylesheet"||(a.state.loading&4)!==0)e.flags&=-16777217;else if(e.flags|=16777216,!Gx(a))if(mx())e.flags|=8192;else throw Gl=or,Is}function Sf(e,a){a!==null&&(e.flags|=4),e.flags&16384&&(a=e.tag!==22?dg():536870912,e.lanes|=a,Wu|=a)}function Ro(e,a){if(!_)switch(e.tailMode){case"visible":break;case"collapsed":for(var t=e.tail,l=null;t!==null;)t.alternate!==null&&(l=t),t=t.sibling;l===null?a||e.tail===null?e.tail=null:e.tail.sibling=null:l.sibling=null;break;default:for(a=e.tail,t=null;a!==null;)a.alternate!==null&&(t=a),a=a.sibling;t===null?e.tail=null:t.sibling=null}}function se(e){var a=e.alternate!==null&&e.alternate.child===e.child,t=0,l=0;if(a)for(var u=e.child;u!==null;)t|=u.lanes|u.childLanes,l|=u.subtreeFlags&1206910976,l|=u.flags&1206910976,u.return=e,u=u.sibling;else for(u=e.child;u!==null;)t|=u.lanes|u.childLanes,l|=u.subtreeFlags,l|=u.flags,u.return=e,u=u.sibling;return e.subtreeFlags|=l,e.childLanes=t,a}function K1(e,a,t){var l=a.pendingProps;switch(Cs(a),a.tag){case 16:case 15:case 0:case 11:case 7:case 8:case 12:case 9:case 14:return se(a),null;case 1:return se(a),null;case 3:return t=a.stateNode,l=null,e!==null&&(l=e.memoizedState.cache),a.memoizedState.cache!==l&&(a.flags|=2048),wt(we),Zu(),t.pendingContext&&(t.context=t.pendingContext,t.pendingContext=null),(e===null||e.child===null)&&(Cu(a)?Ct(a):e===null||e.memoizedState.isDehydrated&&(a.flags&256)===0||(a.flags|=1024,Oi())),se(a),null;case 26:var u=a.type,o=a.memoizedState;return e===null?(Ct(a),o!==null?(se(a),mm(a,o)):(se(a),Hi(a,u,null,l,t))):o?o!==e.memoizedState?(Ct(a),se(a),mm(a,o)):(se(a),a.flags&=-16777217):(e=e.memoizedProps,e!==l&&Ct(a),se(a),Hi(a,u,e,l,t)),null;case 27:if(Jf(a),t=tl.current,u=a.type,e!==null&&a.stateNode!=null)e.memoizedProps!==l&&Ct(a);else{if(!l){if(a.stateNode===null)throw Error(y(166));return se(a),a.subtreeFlags&=-33554433,null}e=rt.current,Cu(a)?Fp(a,e):(e=Hx(u,l,t),a.stateNode=e,Ct(a))}return se(a),a.subtreeFlags&=-33554433,null;case 5:if(Jf(a),u=a.type,e!==null&&a.stateNode!=null)e.memoizedProps!==l&&Ct(a);else{if(!l){if(a.stateNode===null)throw Error(y(166));return se(a),a.subtreeFlags&=-33554433,null}if(o=rt.current,Cu(a))Fp(a,o);else{var n=cn(tl.current);switch(o){case 1:o=n.createElementNS("http://www.w3.org/2000/svg",u);break;case 2:o=n.createElementNS("http://www.w3.org/1998/Math/MathML",u);break;default:switch(u){case"svg":o=n.createElementNS("http://www.w3.org/2000/svg",u);break;case"math":o=n.createElementNS("http://www.w3.org/1998/Math/MathML",u);break;case"script":o=n.createElement("div"),o.innerHTML="<script><\/script>",o=o.removeChild(o.firstChild);break;case"select":o=typeof l.is=="string"?n.createElement("select",{is:l.is}):n.createElement("select"),l.multiple?o.multiple=!0:l.size&&(o.size=l.size);break;default:o=typeof l.is=="string"?n.createElement(u,{is:l.is}):n.createElement(u)}}o[_e]=a,o[sa]=l;e:for(n=a.child;n!==null;){if(n.tag===5||n.tag===6)o.appendChild(n.stateNode);else if(n.tag!==4&&n.tag!==27&&n.child!==null){n.child.return=n,n=n.child;continue}if(n===a)break e;for(;n.sibling===null;){if(n.return===null||n.return===a)break e;n=n.return}n.sibling.return=n.return,n=n.sibling}a.stateNode=o;e:switch(Ve(o,u,l),u){case"button":case"input":case"select":case"textarea":l=!!l.autoFocus;break e;case"img":l=!0;break e;default:l=!1}l&&Ct(a)}}return se(a),a.subtreeFlags&=-33554433,Hi(a,a.type,e===null?null:e.memoizedProps,a.pendingProps,t),null;case 6:if(e&&a.stateNode!=null)e.memoizedProps!==l&&Ct(a);else{if(typeof l!="string"&&a.stateNode===null)throw Error(y(166));if(e=tl.current,Cu(a)){if(e=a.stateNode,t=a.memoizedProps,l=null,u=Ue,u!==null)switch(u.tag){case 27:case 5:l=u.memoizedProps}e[_e]=a,e=!!(e.nodeValue===t||l!==null&&l.suppressHydrationWarning===!0||Ax(e.nodeValue,t)),e||pl(a,!0)}else e=cn(e).createTextNode(l),e[_e]=a,a.stateNode=e}return se(a),null;case 31:if(t=a.memoizedState,e===null||e.memoizedState!==null){if(l=Cu(a),t!==null){if(e===null){if(!l)throw Error(y(318));if(e=a.memoizedState,e=e!==null?e.dehydrated:null,!e)throw Error(y(557));e[_e]=a}else Vl(),(a.flags&128)===0&&(a.memoizedState=null),a.flags|=4;se(a),e=!1}else t=Oi(),e!==null&&e.memoizedState!==null&&(e.memoizedState.hydrationErrors=t),e=!0;if(!e)return a.flags&256?(ha(a),a):(ha(a),null);if((a.flags&128)!==0)throw Error(y(558))}return se(a),null;case 13:if(l=a.memoizedState,e===null||e.memoizedState!==null&&e.memoizedState.dehydrated!==null){if(u=Cu(a),l!==null&&l.dehydrated!==null){if(e===null){if(!u)throw Error(y(318));if(u=a.memoizedState,u=u!==null?u.dehydrated:null,!u)throw Error(y(317));u[_e]=a}else Vl(),(a.flags&128)===0&&(a.memoizedState=null),a.flags|=4;se(a),u=!1}else u=Oi(),e!==null&&e.memoizedState!==null&&(e.memoizedState.hydrationErrors=u),u=!0;if(!u)return a.flags&256?(ha(a),a):(ha(a),null)}return ha(a),(a.flags&128)!==0?(a.lanes=t,a):(t=l!==null,e=e!==null&&e.memoizedState!==null,t&&(l=a.child,u=null,l.alternate!==null&&l.alternate.memoizedState!==null&&l.alternate.memoizedState.cachePool!==null&&(u=l.alternate.memoizedState.cachePool.pool),o=null,l.memoizedState!==null&&l.memoizedState.cachePool!==null&&(o=l.memoizedState.cachePool.pool),o!==u&&(l.flags|=2048)),t!==e&&t&&(a.child.flags|=8192),Sf(a,a.updateQueue),se(a),null);case 4:return Zu(),e===null&&Js(a.stateNode.containerInfo),a.flags|=67108864,se(a),null;case 10:return wt(a.type),se(a),null;case 19:if(Ts(a),l=a.memoizedState,l===null)return se(a),null;if(u=(a.flags&128)!==0,o=l.rendering,o===null)if(u)Ro(l,!1);else{if(ye!==0||e!==null&&(e.flags&128)!==0)for(e=a.child;e!==null;){if(o=fr(e),o!==null){for(a.flags|=128,Ro(l,!1),e=o.updateQueue,a.updateQueue=e,Sf(a,e),a.subtreeFlags=0,e=t,t=a.child;t!==null;)Fg(t,e),t=t.sibling;return fn(a,Pe.current&1|2),_&&St(a,l.treeForkCount),a.child}e=e.sibling}l.tail!==null&&va()>xr&&(a.flags|=128,u=!0,Ro(l,!1),a.lanes=4194304)}else{if(!u)if(e=fr(o),e!==null){if(a.flags|=128,u=!0,e=e.updateQueue,a.updateQueue=e,Sf(a,e),Ro(l,!0),l.tail===null&&l.tailMode!=="collapsed"&&l.tailMode!=="visible"&&!o.alternate&&!_)return se(a),null}else 2*va()-l.renderingStartTime>xr&&t!==536870912&&(a.flags|=128,u=!0,Ro(l,!1),a.lanes=4194304);l.isBackwards?(o.sibling=a.child,a.child=o):(e=l.last,e!==null?e.sibling=o:a.child=o,l.last=o)}if(l.tail!==null){e=l.tail;e:{for(t=e;t!==null;){if(t.alternate!==null){t=!1;break e}t=t.sibling}t=!0}return l.rendering=e,l.tail=e.sibling,l.renderingStartTime=va(),e.sibling=null,o=Pe.current,o=u?o&1|2:o&1,l.tailMode==="visible"||l.tailMode==="collapsed"||!t||_?fn(a,o):(t=o,pe(Xe,a),pe(Pe,t),Qe===null&&(Qe=a)),_&&St(a,l.treeForkCount),e}return se(a),null;case 22:case 23:return ha(a),As(),l=a.memoizedState!==null,e!==null?e.memoizedState!==null!==l&&(a.flags|=8192):l&&(a.flags|=8192),l?(t&536870912)!==0&&(a.flags&128)===0&&(se(a),a.subtreeFlags&6&&(a.flags|=8192)):se(a),t=a.updateQueue,t!==null&&Sf(a,t.retryQueue),t=null,e!==null&&e.memoizedState!==null&&e.memoizedState.cachePool!==null&&(t=e.memoizedState.cachePool.pool),l=null,a.memoizedState!==null&&a.memoizedState.cachePool!==null&&(l=a.memoizedState.cachePool.pool),l!==t&&(a.flags|=2048),e!==null&&Ge(Fl),null;case 24:return t=null,e!==null&&(t=e.memoizedState.cache),a.memoizedState.cache!==t&&(a.flags|=2048),wt(we),se(a),null;case 25:return null;case 30:return a.flags|=33554432,se(a),null}throw Error(y(156,a.tag))}function J1(e,a){switch(Cs(a),a.tag){case 1:return e=a.flags,e&65536?(a.flags=e&-65537|128,a):null;case 3:return wt(we),Zu(),e=a.flags,(e&65536)!==0&&(e&128)===0?(a.flags=e&-65537|128,a):null;case 26:case 27:case 5:return Jf(a),null;case 31:if(a.memoizedState!==null){if(ha(a),a.alternate===null)throw Error(y(340));Vl()}return e=a.flags,e&65536?(a.flags=e&-65537|128,a):null;case 13:if(ha(a),e=a.memoizedState,e!==null&&e.dehydrated!==null){if(a.alternate===null)throw Error(y(340));Vl()}return e=a.flags,e&65536?(a.flags=e&-65537|128,a):null;case 19:return Ts(a),e=a.flags,e&65536?(a.flags=e&-65537|128,e=a.memoizedState,e!==null&&(e.rendering=null,e.tail=null),a.flags|=4,a):null;case 4:return Zu(),null;case 10:return wt(a.type),null;case 22:case 23:return ha(a),As(),e!==null&&Ge(Fl),e=a.flags,e&65536?(a.flags=e&-65537|128,a):null;case 24:return wt(we),null;case 25:return null;default:return null}}function _h(e,a){switch(Cs(a),a.tag){case 3:wt(we),Zu();break;case 26:case 27:case 5:Jf(a);break;case 4:Zu();break;case 31:a.memoizedState!==null&&ha(a);break;case 13:ha(a);break;case 19:Ts(a);break;case 10:wt(a.type);break;case 22:case 23:ha(a),As(),e!==null&&Ge(Fl);break;case 24:wt(we)}}function wn(e,a){try{var t=a.updateQueue,l=t!==null?t.lastEffect:null;if(l!==null){var u=l.next;t=u;do{if((t.tag&e)===e){l=void 0;var o=t.create,n=t.inst;l=o(),n.destroy=l}t=t.next}while(t!==u)}}catch(f){le(a,a.return,f)}}function gl(e,a,t){try{var l=a.updateQueue,u=l!==null?l.lastEffect:null;if(u!==null){var o=u.next;l=o;do{if((l.tag&e)===e){var n=l.inst,f=n.destroy;if(f!==void 0){n.destroy=void 0,u=a;var r=t,i=f;try{i()}catch(p){le(u,r,p)}}}l=l.next}while(l!==o)}}catch(p){le(a,a.return,p)}}function Fh(e){var a=e.updateQueue;if(a!==null){var t=e.stateNode;try{Jg(a,t)}catch(l){le(e,e.return,l)}}}function Gh(e,a,t){t.props=Kl(e.type,e.memoizedProps),t.state=e.memoizedState;try{t.componentWillUnmount()}catch(l){le(e,a,l)}}function tt(e,a){try{var t=e.ref;if(t!==null){switch(e.tag){case 26:case 27:case 5:var l=e.stateNode;break;case 30:var u=e.stateNode,o=Tt(e.memoizedProps,u);(u.ref===null||u.ref.name!==o)&&(u.ref=Rx(o)),l=u.ref;break;case 7:if(e.stateNode===null){var n=new Ia(e);da(e.child,!1,Nv,n,void 0,void 0),e.stateNode=n}l=e.stateNode;break;default:l=e.stateNode}typeof t=="function"?e.refCleanup=t(l):t.current=l}}catch(f){le(e,a,f)}}function Ne(e,a){var t=e.ref,l=e.refCleanup;if(t!==null)if(typeof l=="function")try{l()}catch(u){le(e,a,u)}finally{e.refCleanup=null,e=e.alternate,e!=null&&(e.refCleanup=null)}else if(typeof t=="function")try{t(null)}catch(u){le(e,a,u)}else t.current=null}function cr(e,a){if((e.tag===5||e.tag===27||e.tag===6)&&e.alternate===null&&a!==null)for(var t=0;t<a.length;t++)qx(e.stateNode,a[t])}function gm(e){for(var a=e.return;a!==null&&(Vs(a)&&qx(e.stateNode,a.stateNode),!Ps(a));)a=a.return}function Ko(e){for(var a=e.return;a!==null&&(Vs(a)&&_v(e.stateNode,a.stateNode),!Ps(a));)a=a.return}function Ps(e){return e.tag===5||e.tag===3||e.tag===27}function Vs(e){return e&&e.tag===7&&e.stateNode!==null}function Od(e){var a=e.type,t=e.memoizedProps,l=e.stateNode;try{e:switch(a){case"button":case"input":case"select":case"textarea":t.autoFocus&&l.focus();break e;case"img":t.src?l.src=t.src:t.srcSet&&(l.srcset=t.srcSet)}}catch(u){le(e,e.return,u)}}function Ni(e,a,t){try{var l=e.stateNode;Cv(l,e.type,t,a),l[sa]=a}catch(u){le(e,e.return,u)}}function Ph(e){return e.tag===5||e.tag===3||e.tag===26||e.tag===27&&Ll(e.type)||e.tag===4}function _i(e){e:for(;;){for(;e.sibling===null;){if(e.return===null||Ph(e.return))return null;e=e.return}for(e.sibling.return=e.return,e=e.sibling;e.tag!==5&&e.tag!==6&&e.tag!==18;){if(e.tag===27&&Ll(e.type)||e.flags&2||e.child===null||e.tag===4)continue e;e.child.return=e,e=e.child}if(!(e.flags&2))return e.stateNode}}function Ed(e,a,t,l){var u=e.tag;if(u===5||u===6)u=e.stateNode,a?(t.nodeType===9?t.body:t.nodeName==="HTML"?t.ownerDocument.body:t).insertBefore(u,a):(a=t.nodeType===9?t.body:t.nodeName==="HTML"?t.ownerDocument.body:t,a.appendChild(u),t=t._reactRootContainer,t!=null||a.onclick!==null||(a.onclick=ot)),cr(e,l),Q=!0;else if(u!==4&&(u===27&&(cr(e,l),l=null,Ll(e.type)&&(t=e.stateNode,a=null)),e=e.child,e!==null))for(Ed(e,a,t,l),e=e.sibling;e!==null;)Ed(e,a,t,l),e=e.sibling}function pr(e,a,t,l){var u=e.tag;if(u===5||u===6)u=e.stateNode,a?t.insertBefore(u,a):t.appendChild(u),cr(e,l),Q=!0;else if(u!==4&&(u===27&&(cr(e,l),l=null,Ll(e.type)&&(t=e.stateNode)),e=e.child,e!==null))for(pr(e,a,t,l),e=e.sibling;e!==null;)pr(e,a,t,l),e=e.sibling}function Vh(e){var a=e.stateNode,t=e.memoizedProps;try{for(var l=e.type,u=a.attributes;u.length;)a.removeAttributeNode(u[0]);Ve(a,l,t),a[_e]=e,a[sa]=t}catch(o){le(e,e.return,o)}}var mr=!1,xa=null;function hm(e){(e.tag===30||(e.subtreeFlags&33554432)!==0)&&(mr=!0)}var lt=null;function xm(){var e=lt;return lt=null,e}var fa=0;function so(e,a,t,l,u){return fa=0,Xh(e.child,a,t,l,u)}function Xh(e,a,t,l,u){for(var o=!1;e!==null;){if(e.tag===5){var n=e.stateNode;if(l!==null){var f=es(n);l.push(f),f.view&&(o=!0)}else o||es(n).view&&(o=!0);mr=!0,Mx(n,fa===0?a:a+"_"+fa,t),fa++}else(e.tag!==22||e.memoizedState===null)&&(e.tag===30&&u||Xh(e.child,a,t,l,u)&&(o=!0));e=e.sibling}return o}function dt(e,a){for(;e!==null;)e.tag===5?Dx(e.stateNode,e.memoizedProps):(e.tag!==22||e.memoizedState===null)&&(e.tag===30&&a||dt(e.child,a)),e=e.sibling}function _f(e){if((e.subtreeFlags&18874368)!==0)for(e=e.child;e!==null;){if((e.tag!==22||e.memoizedState===null)&&(_f(e),e.tag===30&&(e.flags&18874368)!==0&&e.stateNode.paired)){var a=e.memoizedProps;if(a.name==null||a.name==="auto")throw Error(y(544));var t=a.name;a=Ot(a.default,a.share),a!=="none"&&(so(e,t,a,null,!1)||dt(e.child,!1))}e=e.sibling}}function zd(e,a){if(e.tag===30){var t=e.stateNode,l=e.memoizedProps,u=Tt(l,t),o=Ot(l.default,t.paired?l.share:l.enter);o!=="none"?so(e,u,o,null,!1)?(_f(e),t.paired||a||$u(e,l.onEnter)):dt(e.child,!1):_f(e)}else if((e.subtreeFlags&33554432)!==0)for(e=e.child;e!==null;)zd(e,a),e=e.sibling;else _f(e)}function qd(e){if(xa!==null&&xa.size!==0){var a=xa;if((e.subtreeFlags&18874368)!==0)for(e=e.child;e!==null;){if(e.tag!==22||e.memoizedState===null){if(e.tag===30&&(e.flags&18874368)!==0){var t=e.memoizedProps,l=t.name;if(l!=null&&l!=="auto"){var u=a.get(l);if(u!==void 0){var o=Ot(t.default,t.share);if(o!=="none"&&(so(e,l,o,null,!1)?(o=e.stateNode,u.paired=o,o.paired=u,$u(e,t.onShare)):dt(e.child,!1)),a.delete(l),a.size===0)break}}}qd(e)}e=e.sibling}}}function Ud(e){if(e.tag===30){var a=e.memoizedProps,t=Tt(a,e.stateNode),l=xa!==null?xa.get(t):void 0,u=Ot(a.default,l!==void 0?a.share:a.exit);u!=="none"&&(so(e,t,u,null,!1)?l!==void 0?(u=e.stateNode,l.paired=u,u.paired=l,xa.delete(t),$u(e,a.onShare)):$u(e,a.onExit):dt(e.child,!1)),xa!==null&&qd(e)}else if((e.subtreeFlags&33554432)!==0)for(e=e.child;e!==null;)Ud(e),e=e.sibling;else xa!==null&&qd(e)}function Yh(e){for(e=e.child;e!==null;){if(e.tag===30){var a=e.memoizedProps,t=Tt(a,e.stateNode);a=Ot(a.default,a.update),e.flags&=-5,a!=="none"&&so(e,t,a,e.memoizedState=[],!1)}else(e.subtreeFlags&33554432)!==0&&Yh(e);e=e.sibling}}function Hd(e){if((e.subtreeFlags&18874368)!==0)for(e=e.child;e!==null;){if(e.tag!==22||e.memoizedState===null){if(e.tag===30&&(e.flags&18874368)!==0){var a=e.stateNode;a.paired!==null&&(a.paired=null,dt(e.child,!1))}Hd(e)}e=e.sibling}}function Ff(e){if(e.tag===30)e.stateNode.paired=null,dt(e.child,!1),Hd(e);else if((e.subtreeFlags&33554432)!==0)for(e=e.child;e!==null;)Ff(e),e=e.sibling;else Hd(e)}function jh(e){for(e=e.child;e!==null;)e.tag===30?dt(e.child,!1):(e.subtreeFlags&33554432)!==0&&jh(e),e=e.sibling}function Xs(e,a,t,l,u,o,n){for(var f=!1;a!==null;){if(a.tag===5){var r=a.stateNode;if(o!==null&&fa<o.length){var i=o[fa],p=es(r);(i.view||p.view)&&(f=!0);var h;if(h=(e.flags&4)===0)if(p.clip)h=!0;else{h=i.rect;var s=p.rect;h=h.y!==s.y||h.x!==s.x||h.height!==s.height||h.width!==s.width}h&&(e.flags|=4),p.abs?p=!i.abs:(i=i.rect,p=p.rect,p=i.height!==p.height||i.width!==p.width),p&&(e.flags|=32)}else e.flags|=32;(e.flags&4)!==0&&Mx(r,fa===0?t:t+"_"+fa,u),f&&(e.flags&4)!==0||(lt===null&&(lt=[]),lt.push(r,fa===0?l:l+"_"+fa,a.memoizedProps)),fa++}else(a.tag!==22||a.memoizedState===null)&&(a.tag===30&&n?e.flags|=a.flags&32:Xs(e,a.child,t,l,u,o,n)&&(f=!0));a=a.sibling}return f}function Zh(e,a){for(e=e.child;e!==null;){if(e.tag===30){var t=e.memoizedProps,l=e.stateNode,u=Tt(t,l),o=Ot(t.default,t.update);if(a){l=l.clones;var n=l===null?null:l.map(Tv)}else n=e.memoizedState,e.memoizedState=null;l=e;var f=e.child;fa=0,u=Xs(l,f,u,u,o,n,!1),(e.flags&4)!==0&&u&&(a||$u(e,t.onUpdate))}else(e.subtreeFlags&33554432)!==0&&Zh(e,a);e=e.sibling}}var Ee=!1,$=!1,$a=!1,Fi=!1,Lm=typeof WeakSet=="function"?WeakSet:Set,ze=null,et=!1,_o=!1,gr=!1,Nd=!1;function W1(e,a,t){if(e=e.containerInfo,Jd=oo,e=Og(e),xs(e)){if("selectionStart"in e)var l={start:e.selectionStart,end:e.selectionEnd};else e:{l=(l=e.ownerDocument)&&l.defaultView||window;var u=l.getSelection&&l.getSelection();if(u&&u.rangeCount!==0){l=u.anchorNode;var o=u.anchorOffset,n=u.focusNode;u=u.focusOffset;try{l.nodeType,n.nodeType}catch{l=null;break e}var f=0,r=-1,i=-1,p=0,h=0,s=e,c=null;a:for(;;){for(var v;s!==l||o!==0&&s.nodeType!==3||(r=f+o),s!==n||u!==0&&s.nodeType!==3||(i=f+u),s.nodeType===3&&(f+=s.nodeValue.length),(v=s.firstChild)!==null;)c=s,s=v;for(;;){if(s===e)break a;if(c===l&&++p===o&&(r=f),c===n&&++h===u&&(i=f),(v=s.nextSibling)!==null)break;s=c,c=s.parentNode}s=v}l=r===-1||i===-1?null:{start:r,end:i}}else l=null}l=l||{start:0,end:0}}else l=null;for(Wd={focusedElem:e,selectionRange:l},oo=!1,t=(t&335544064)===t,ze=a,a=t?9270:1024;ze!==null;){if(e=ze,t&&(l=e.deletions,l!==null))for(o=0;o<l.length;o++)t&&Ud(l[o]);if(e.alternate===null&&(e.flags&2)!==0)t&&hm(e),bf(t);else{if(e.tag===22){if(l=e.alternate,e.memoizedState!==null){l!==null&&l.memoizedState===null&&t&&Ud(l),bf(t);continue}else if(l!==null&&l.memoizedState!==null){t&&hm(e),bf(t);continue}}l=e.child,(e.subtreeFlags&a)!==0&&l!==null?(l.return=e,ze=l):(t&&Yh(e),bf(t))}}xa=null}function bf(e){for(;ze!==null;){var a=ze,t=e,l=a.alternate,u=a.flags;switch(a.tag){case 0:case 11:case 15:break;case 1:if((u&1024)!==0&&l!==null){t=void 0,u=l.memoizedProps,l=l.memoizedState;var o=a.stateNode;try{var n=Kl(a.type,u);t=o.getSnapshotBeforeUpdate(n,l),o.__reactInternalSnapshotBeforeUpdate=t}catch(f){le(a,a.return,f)}}break;case 3:if((u&1024)!==0){if(l=a.stateNode.containerInfo,t=l.nodeType,t===9)as(l);else if(t===1)switch(l.nodeName){case"HEAD":case"HTML":case"BODY":as(l);break;default:l.textContent=""}}break;case 5:case 26:case 27:case 6:case 4:case 17:break;case 30:t&&l!==null&&(t=Tt(l.memoizedProps,l.stateNode),u=a.memoizedProps,u=Ot(u.default,u.update),u!=="none"&&so(l,t,u,l.memoizedState=[],!0));break;default:if((u&1024)!==0)throw Error(y(163))}if(l=a.sibling,l!==null){l.return=a.return,ze=l;break}ze=a.return}}function Qh(e,a,t){var l=t.flags;switch(t.tag){case 0:case 11:case 15:at(e,t),l&4&&wn(5,t);break;case 1:if(at(e,t),l&4)if(e=t.stateNode,a===null)try{e.componentDidMount()}catch(n){le(t,t.return,n)}else{var u=Kl(t.type,a.memoizedProps);a=a.memoizedState;try{e.componentDidUpdate(u,a,e.__reactInternalSnapshotBeforeUpdate)}catch(n){le(t,t.return,n)}}l&64&&Fh(t),l&512&&tt(t,t.return);break;case 3:if(at(e,t),l&64&&(e=t.updateQueue,e!==null)){if(a=null,t.child!==null)switch(t.child.tag){case 27:case 5:a=t.child.stateNode;break;case 1:a=t.child.stateNode}try{Jg(e,a)}catch(n){le(t,t.return,n)}}break;case 27:a===null&&l&4&&Vh(t);case 26:case 5:at(e,t),a===null&&l&4&&Od(t),l&512&&tt(t,t.return);break;case 12:at(e,t);break;case 31:at(e,t),l&4&&$h(e,t);break;case 13:at(e,t),l&4&&ex(e,t),l&64&&(e=t.memoizedState,e!==null&&(e=e.dehydrated,e!==null&&(t=dv.bind(null,t),Pv(e,t))));break;case 22:if(l=t.memoizedState!==null||Ee,!l){var o=a!==null&&a.memoizedState!==null||$;a=Ee,u=$,Ee=l,($=o)&&!u?(l=2,(t.subtreeFlags&8772)!==0&&(l|=1),Pa(e,t,l)):at(e,t),Ee=a,$=u}break;case 30:at(e,t),l&512&&tt(t,t.return);break;case 7:l&512&&tt(t,t.return);default:at(e,t)}}function _d(e,a){for(e=e.child;e!==null;)Kh(e,a),e=e.sibling}function Kh(e,a){switch(e.tag){case 5:case 26:try{var t=e.stateNode;if(a){var l=t.style;typeof l.setProperty=="function"?l.setProperty("display","none","important"):l.display="none"}else{var u=e.stateNode,o=e.memoizedProps.style,n=o!=null&&o.hasOwnProperty("display")?o.display:null;u.style.display=n==null||typeof n=="boolean"?"":(""+n).trim()}}catch(r){le(e,e.return,r)}Fd(e,a);break;case 6:try{e.stateNode.nodeValue=a?"":e.memoizedProps,Q=!0}catch(r){le(e,e.return,r)}break;case 18:try{var f=e.stateNode;a?Em(f,!0):Em(e.stateNode,!1)}catch(r){le(e,e.return,r)}break;case 22:case 23:e.memoizedState===null&&_d(e,a);break;default:_d(e,a)}}function Fd(e,a){if(e.subtreeFlags&67108864)for(e=e.child;e!==null;){e:{var t=e,l=a;switch(t.tag){case 4:Kh(t,l);break e;case 22:t.memoizedState===null&&Fd(t,l);break e;default:Fd(t,l)}}e=e.sibling}}function Jh(e){var a=e.alternate;a!==null&&(e.alternate=null,Jh(a)),e.child=null,e.deletions=null,e.sibling=null,e.tag===5&&(a=e.stateNode,a!==null&&wr(a)),e.stateNode=null,e.return=null,e.dependencies=null,e.memoizedProps=null,e.memoizedState=null,e.pendingProps=null,e.stateNode=null,e.updateQueue=null}var ge=null,oa=!1;function Ga(e,a,t){for(t=t.child;t!==null;)Wh(e,a,t),t=t.sibling}function Wh(e,a,t){if(ya&&typeof ya.onCommitFiberUnmount=="function")try{ya.onCommitFiberUnmount(Ln,t)}catch{}switch(t.tag){case 26:$||Ne(t,a),Ga(e,a,t),t.memoizedState?t.memoizedState.count--:t.stateNode&&!$&&(t=t.stateNode,t.parentNode.removeChild(t));break;case 27:$||Ne(t,a),Ko(t);var l=ge,u=oa;Ll(t.type)&&(ge=t.stateNode,oa=!1),Ga(e,a,t),Nx(t.stateNode,t.type,t.memoizedProps),ge=l,oa=u;break;case 5:$||Ne(t,a),Ko(t);case 6:if(t.tag===6&&Ko(t),l=ge,u=oa,ge=null,Ga(e,a,t),ge=l,oa=u,ge!==null)if(oa)try{(ge.nodeType===9?ge.body:ge.nodeName==="HTML"?ge.ownerDocument.body:ge).removeChild(t.stateNode),Q=!0}catch(o){le(t,a,o)}else try{ge.removeChild(t.stateNode),Q=!0}catch(o){le(t,a,o)}break;case 18:ge!==null&&(oa?(e=ge,Om(e.nodeType===9?e.body:e.nodeName==="HTML"?e.ownerDocument.body:e,t.stateNode),no(e)):Om(ge,t.stateNode));break;case 4:l=ge,u=oa,ge=t.stateNode.containerInfo,oa=!0,Ga(e,a,t),ge=l,oa=u;break;case 0:case 11:case 14:case 15:gl(2,t,a),$||gl(4,t,a),Ga(e,a,t);break;case 1:$||(Ne(t,a),l=t.stateNode,typeof l.componentWillUnmount=="function"&&Gh(t,a,l)),Ga(e,a,t);break;case 21:Ga(e,a,t);break;case 22:$=(l=$)||t.memoizedState!==null,Ga(e,a,t),$=l;break;case 30:Ne(t,a),Ga(e,a,t);break;case 7:$||Ne(t,a),Ga(e,a,t);break;default:Ga(e,a,t)}}function $h(e,a){if(a.memoizedState===null&&(e=a.alternate,e!==null&&(e=e.memoizedState,e!==null))){e=e.dehydrated;try{no(e)}catch(t){le(a,a.return,t)}}}function ex(e,a){if(a.memoizedState===null&&(e=a.alternate,e!==null&&(e=e.memoizedState,e!==null&&(e=e.dehydrated,e!==null))))try{no(e)}catch(t){le(a,a.return,t)}}function $1(e){switch(e.tag){case 31:case 13:case 19:var a=e.stateNode;return a===null&&(a=e.stateNode=new Lm),a;case 22:return e=e.stateNode,a=e._retryCache,a===null&&(a=e._retryCache=new Lm),a;default:throw Error(y(435,e.tag))}}function If(e,a){var t=$1(e);a.forEach(function(l){if(!t.has(l)){t.add(l);var u=sv.bind(null,e,l);l.then(u,u)}})}function ea(e,a,t){var l=a.deletions;if(l!==null)for(var u=0;u<l.length;u++){var o=l[u],n=e,f=a,r=f;e:for(;r!==null;){switch(r.tag){case 27:if(Ll(r.type)){ge=r.stateNode,oa=!1;break e}break;case 5:ge=r.stateNode,oa=!1;break e;case 3:case 4:ge=r.stateNode.containerInfo,oa=!0;break e}r=r.return}if(ge===null)throw Error(y(160));Wh(n,f,o),ge=null,oa=!1,n=o.alternate,n!==null&&(n.return=null),o.return=null}if(a.subtreeFlags&13886)for(a=a.child;a!==null;)ax(a,e,t),a=a.sibling}var Va=null;function ax(e,a,t){var l=e.alternate,u=e.flags;switch(e.tag){case 0:case 11:case 14:case 15:if(u&4&&(l=e.updateQueue,l=l!==null?l.events:null,l!==null))for(var o=0;o<l.length;o++){var n=l[o];n.ref.impl=n.nextImpl}ea(a,e,t),aa(e),u&4&&(gl(3,e,e.return),wn(3,e),gl(5,e,e.return));break;case 1:ea(a,e,t),aa(e),u&512&&($||l===null||Ne(l,l.return)),u&64&&Ee&&(e=e.updateQueue,e!==null&&(a=e.callbacks,a!==null&&(t=e.shared.hiddenCallbacks,e.shared.hiddenCallbacks=t===null?a:t.concat(a))));break;case 26:if(o=Va,ea(a,e,t),aa(e),u&512&&($||l===null||Ne(l,l.return)),u&4)if(u=l!==null?l.memoizedState:null,t=e.memoizedState,l===null)if(t===null)if(e.stateNode===null)if(Ee)e.stateNode=kx(e.type,e.memoizedProps,a.containerInfo,e);else{e:{a=e.type,t=e.memoizedProps,u=o.ownerDocument||o;a:switch(a){case"title":l=u.getElementsByTagName("title")[0],(!l||l[Cn]||l[_e]||l.namespaceURI==="http://www.w3.org/2000/svg"||l.hasAttribute("itemprop"))&&(l=u.createElement(a),u.head.insertBefore(l,u.querySelector("head > title"))),Ve(l,a,t),l[_e]=e,qe(l),a=l;break e;case"link":if(o=Gm("link","href",u).get(a+(t.href||""))){for(n=0;n<o.length;n++)if(l=o[n],l.getAttribute("href")===(t.href==null||t.href===""?null:t.href)&&l.getAttribute("rel")===(t.rel==null?null:t.rel)&&l.getAttribute("title")===(t.title==null?null:t.title)&&l.getAttribute("crossorigin")===(t.crossOrigin==null?null:t.crossOrigin)){o.splice(n,1);break a}}l=u.createElement(a),Ve(l,a,t),u.head.appendChild(l);break;case"meta":if(o=Gm("meta","content",u).get(a+(t.content||""))){for(n=0;n<o.length;n++)if(l=o[n],l.getAttribute("content")===(t.content==null?null:""+t.content)&&l.getAttribute("name")===(t.name==null?null:t.name)&&l.getAttribute("property")===(t.property==null?null:t.property)&&l.getAttribute("http-equiv")===(t.httpEquiv==null?null:t.httpEquiv)&&l.getAttribute("charset")===(t.charSet==null?null:t.charSet)){o.splice(n,1);break a}}l=u.createElement(a),Ve(l,a,t),u.head.appendChild(l);break;default:throw Error(y(468,a))}l[_e]=e,qe(l),a=l}e.stateNode=a}else Ee||us(o,e.type,e.stateNode);else e.stateNode=Fm(o,t,e.memoizedProps);else u!==t?(u===null?(a=l.stateNode,a===null||$||a.parentNode.removeChild(a)):u.count--,t===null?Ee||us(o,e.type,e.stateNode):Fm(o,t,e.memoizedProps)):t===null&&e.stateNode!==null&&Ni(e,e.memoizedProps,l.memoizedProps);break;case 27:ea(a,e,t),aa(e),u&512&&($||l===null||Ne(l,l.return)),l!==null&&u&4&&Ni(e,e.memoizedProps,l.memoizedProps);break;case 5:if(o=$a,$a=!1,ea(a,e,t),$a=o,aa(e),u&512&&($||l===null||Ne(l,l.return)),e.flags&32){a=e.stateNode;try{Ku(a,""),Q=!0}catch(p){le(e,e.return,p)}}u&4&&e.stateNode!=null&&(a=e.memoizedProps,Ni(e,a,l!==null?l.memoizedProps:a)),u&1024&&(Fi=!0);break;case 6:if(ea(a,e,t),aa(e),u&4){if(e.stateNode===null)throw Error(y(162));a=e.memoizedProps,t=e.stateNode;try{t.nodeValue=a,Q=!0}catch(p){le(e,e.return,p)}}break;case 3:if(Q=!1,Xf=null,o=Va,Va=pn(a.containerInfo),ea(a,e,t),Va=o,aa(e),u&4&&l!==null&&l.memoizedState.isDehydrated)try{no(a.containerInfo)}catch(p){le(e,e.return,p)}Fi&&(Fi=!1,tx(e)),Q=!1;break;case 4:u=$a,$a=Ee,l=Ip(),o=Va,Va=pn(e.stateNode.containerInfo),ea(a,e,t),aa(e),Va=o,Q&&_o&&(gr=!0),Q=l,$a=u;break;case 12:ea(a,e,t),aa(e);break;case 31:ea(a,e,t),aa(e),u&4&&(a=e.updateQueue,a!==null&&(e.updateQueue=null,If(e,a)));break;case 13:ea(a,e,t),aa(e),e.child.flags&8192&&e.memoizedState!==null!=(l!==null&&l.memoizedState!==null)&&(Hr=va()),u&4&&(a=e.updateQueue,a!==null&&(e.updateQueue=null,If(e,a)));break;case 22:o=e.memoizedState!==null,n=l!==null&&l.memoizedState!==null;var f=Ee,r=$,i=$a;Ee=f||o,$a=i||o,$=r||n,ea(a,e,t),$=r,$a=i,Ee=f,aa(e),u&8192&&(a=e.stateNode,a._visibility=o?a._visibility&-2:a._visibility|1,!o||l===null||n||Ee||$||(a=n||$,t=Ee,l=$,Ee=o||Ee,$=a,Yt(e,2),Ee=t,$=l),!o&&$a||_d(e,o)),u&4&&(a=e.updateQueue,a!==null&&(t=a.retryQueue,t!==null&&(a.retryQueue=null,If(e,t))));break;case 19:ea(a,e,t),aa(e),u&4&&(a=e.updateQueue,a!==null&&(e.updateQueue=null,If(e,a)));break;case 30:u&512&&($||l===null||Ne(l,l.return)),u=Ip(),o=_o,n=(t&335544064)===t,f=e.memoizedProps,_o=n&&Ot(f.default,f.update)!=="none",ea(a,e,t),aa(e),n&&l!==null&&Q&&(e.flags|=4),_o=o,Q=u;break;case 21:break;case 7:u&512&&($||l===null||Ne(l,l.return)),l&&l.stateNode!==null&&(l.stateNode._fragmentFiber=e);default:ea(a,e,t),aa(e)}}function aa(e){var a=e.flags;if(a&2){try{for(var t,l=e.return;l!==null;){if(Ph(l)){t=l;break}l=l.return}l=null;for(var u=e.return;u!==null;){if(Vs(u)){var o=u.stateNode;l===null?l=[o]:l.push(o)}if(Ps(u))break;u=u.return}var n=l;if(t==null)throw Error(y(160));switch(t.tag){case 27:var f=t.stateNode,r=_i(e);pr(e,r,f,n);break;case 5:var i=t.stateNode;t.flags&32&&(Ku(i,""),t.flags&=-33);var p=_i(e);pr(e,p,i,n);break;case 3:case 4:var h=t.stateNode.containerInfo,s=_i(e);Ed(e,s,h,n);break;default:throw Error(y(161))}}catch(c){le(e,e.return,c)}e.flags&=-3}a&4096&&(e.flags&=-4097)}function tx(e){if(e.subtreeFlags&1024)for(e=e.child;e!==null;){var a=e;tx(a),a.tag===5&&a.flags&1024&&(a=a.stateNode,oo=!0,a.reset(),oo=!1),e=e.sibling}}function Su(e,a){if(a.subtreeFlags&9270)for(a=a.child;a!==null;)lx(a,e),a=a.sibling;else Zh(a,!1)}function lx(e,a){var t=e.alternate;if(t===null)zd(e,!1);else switch(e.tag){case 3:if(Nd=et=!1,xm(),Su(a,e),!et&&!gr){if(e=lt,e!==null)for(var l=0;l<e.length;l+=3){t=e[l];var u=e[l+1];Dx(t,e[l+2]),t=t.ownerDocument.documentElement,t!==null&&t.animate({opacity:[0,0],pointerEvents:["none","none"]},{duration:0,fill:"forwards",pseudoElement:"::view-transition-group("+u+")"})}e=a.containerInfo,e=e.nodeType===9?e.documentElement:e.ownerDocument.documentElement,e!==null&&e.style.viewTransitionName===""&&(e.style.viewTransitionName="none",e.animate({opacity:[0,0],pointerEvents:["none","none"]},{duration:0,fill:"forwards",pseudoElement:"::view-transition-group(root)"}),e.animate({width:[0,0],height:[0,0]},{duration:0,fill:"forwards",pseudoElement:"::view-transition"})),Nd=!0}lt=null;break;case 5:Su(a,e);break;case 4:l=et,et=!1,Su(a,e),et&&(gr=!0),et=l;break;case 22:e.memoizedState===null&&(t.memoizedState!==null?zd(e,!1):Su(a,e));break;case 30:l=et,u=xm(),et=!1,Su(a,e),et&&(e.flags|=4);var o=e.memoizedProps,n=e.stateNode;a=Tt(o,n),n=Tt(t.memoizedProps,n);var f=Ot(o.default,o.update);f==="none"?a=!1:(o=t.memoizedState,t.memoizedState=null,t=e.child,fa=0,a=Xs(e,t,a,n,f,o,!0),fa!==(o===null?0:o.length)&&(e.flags|=32)),(e.flags&4)!==0&&a?($u(e,e.memoizedProps.onUpdate),lt=u):u!==null&&(u.push.apply(u,lt),lt=u),et=(e.flags&32)!==0?!0:l;break;default:Su(a,e)}}function at(e,a){if(a.subtreeFlags&8772)for(a=a.child;a!==null;)Qh(e,a.alternate,a),a=a.sibling}function Yt(e,a){for(e=e.child;e!==null;){var t=e,l=a;switch(t.tag){case 0:case 11:case 14:case 15:gl(4,t,t.return),Yt(t,l);break;case 1:Ne(t,t.return);var u=t.stateNode;typeof u.componentWillUnmount=="function"&&Gh(t,t.return,u),Yt(t,l);break;case 27:(l&2)!==0&&Nx(t.stateNode,t.type,t.memoizedProps);case 5:Ne(t,t.return),t.tag!==5&&t.tag!==27||Ko(t),Yt(t,l);break;case 6:Ko(t);break;case 26:Ne(t,t.return),u=t.stateNode,t.memoizedState!==null||u===null||$||u.parentNode.removeChild(u),Yt(t,l);break;case 22:t.memoizedState===null&&Yt(t,l);break;case 30:Ne(t,t.return),Yt(t,l);break;case 7:Ne(t,t.return);default:Yt(t,l)}e=e.sibling}}function Pa(e,a,t){for(t=(a.subtreeFlags&8772)!==0?t:t&-2,a=a.child;a!==null;){var l=a.alternate,u=e,o=a,n=o.flags,f=(t&1)!==0;switch(o.tag){case 0:case 11:case 15:Pa(u,o,t),wn(4,o);break;case 1:if(Pa(u,o,t),l=o,u=l.stateNode,typeof u.componentDidMount=="function")try{u.componentDidMount()}catch(p){le(l,l.return,p)}if(l=o,u=l.updateQueue,u!==null){var r=l.stateNode;try{var i=u.shared.hiddenCallbacks;if(i!==null)for(u.shared.hiddenCallbacks=null,u=0;u<i.length;u++)Kg(i[u],r)}catch(p){le(l,l.return,p)}}f&&n&64&&Fh(o),tt(o,o.return);break;case 27:(t&2)!==0&&Vh(o);case 5:o.tag!==5&&o.tag!==27||gm(o),Pa(u,o,t),f&&l===null&&n&4&&Od(o),tt(o,o.return);break;case 6:gm(o);break;case 26:r=o.stateNode,o.memoizedState!==null||r===null||Ee||us(pn(r.ownerDocument),o.type,r),Pa(u,o,t),f&&l===null&&n&4&&Od(o),tt(o,o.return);break;case 12:Pa(u,o,t);break;case 31:Pa(u,o,t),f&&n&4&&$h(u,o);break;case 13:Pa(u,o,t),f&&n&4&&ex(u,o);break;case 22:o.memoizedState===null&&Pa(u,o,t),tt(o,o.return);break;case 30:Pa(u,o,t),tt(o,o.return);break;case 7:tt(o,o.return);default:Pa(u,o,t)}a=a.sibling}}function Ys(e,a){var t=null;e!==null&&e.memoizedState!==null&&e.memoizedState.cachePool!==null&&(t=e.memoizedState.cachePool.pool),e=null,a.memoizedState!==null&&a.memoizedState.cachePool!==null&&(e=a.memoizedState.cachePool.pool),e!==t&&(e!=null&&e.refCount++,t!=null&&bn(t))}function js(e,a){e=null,a.alternate!==null&&(e=a.alternate.memoizedState.cache),a=a.memoizedState.cache,a!==e&&(a.refCount++,e!=null&&bn(e))}function ka(e,a,t,l){var u=(t&335544064)===t;if(a.subtreeFlags&(u?10262:10256))for(a=a.child;a!==null;)ux(e,a,t,l),a=a.sibling;else u&&jh(a)}function ux(e,a,t,l){var u=(t&335544064)===t;u&&a.alternate===null&&a.return!==null&&a.return.alternate!==null&&Ff(a);var o=a.flags;switch(a.tag){case 0:case 11:case 15:ka(e,a,t,l),o&2048&&wn(9,a);break;case 1:ka(e,a,t,l);break;case 3:ka(e,a,t,l),u&&Nd&&(e=e.containerInfo,e=e.nodeType===9?e.body:e.nodeName==="HTML"?e.ownerDocument.body:e,e.style.viewTransitionName==="root"&&(e.style.viewTransitionName=""),e=e.ownerDocument.documentElement,e!==null&&e.style.viewTransitionName==="none"&&(e.style.viewTransitionName="")),o&2048&&(o=null,a.alternate!==null&&(o=a.alternate.memoizedState.cache),a=a.memoizedState.cache,a!==o&&(a.refCount++,o!=null&&bn(o)));break;case 12:if(o&2048){ka(e,a,t,l),o=a.stateNode;try{var n=a.memoizedProps,f=n.id,r=n.onPostCommit;typeof r=="function"&&r(f,a.alternate===null?"mount":"update",o.passiveEffectDuration,-0)}catch(i){le(a,a.return,i)}}else ka(e,a,t,l);break;case 31:ka(e,a,t,l);break;case 13:ka(e,a,t,l);break;case 23:break;case 22:n=a.stateNode,f=a.alternate,a.memoizedState!==null?(u&&f!==null&&f.memoizedState===null&&Ff(f),n._visibility&2?ka(e,a,t,l):Jo(e,a)):(u&&f!==null&&f.memoizedState!==null&&Ff(a),n._visibility&2?ka(e,a,t,l):(n._visibility|=2,Iu(e,a,t,l,(a.subtreeFlags&10256)!==0||!1))),o&2048&&Ys(f,a);break;case 24:ka(e,a,t,l),o&2048&&js(a.alternate,a);break;case 30:u&&(o=a.alternate,o!==null&&(dt(o.child,!0),dt(a.child,!0))),ka(e,a,t,l);break;default:ka(e,a,t,l)}}function Iu(e,a,t,l,u){for(u=u&&((a.subtreeFlags&10256)!==0||!1),a=a.child;a!==null;){var o=e,n=a,f=t,r=l,i=n.flags;switch(n.tag){case 0:case 11:case 15:Iu(o,n,f,r,u),wn(8,n);break;case 23:break;case 22:var p=n.stateNode;n.memoizedState!==null?p._visibility&2?Iu(o,n,f,r,u):Jo(o,n):(p._visibility|=2,Iu(o,n,f,r,u)),u&&i&2048&&Ys(n.alternate,n);break;case 24:Iu(o,n,f,r,u),u&&i&2048&&js(n.alternate,n);break;default:Iu(o,n,f,r,u)}a=a.sibling}}function Jo(e,a){if(a.subtreeFlags&10256)for(a=a.child;a!==null;){var t=e,l=a,u=l.flags;switch(l.tag){case 22:Jo(t,l),u&2048&&Ys(l.alternate,l);break;case 24:Jo(t,l),u&2048&&js(l.alternate,l);break;default:Jo(t,l)}a=a.sibling}}var ql=8192;function Ol(e,a,t){if(e.subtreeFlags&ql)for(e=e.child;e!==null;)ox(e,a,t),e=e.sibling}function ox(e,a,t){switch(e.tag){case 26:Ol(e,a,t),e.flags&ql&&(e.memoizedState!==null?ly(t,Va,e.memoizedState,e.memoizedProps):(e=e.stateNode,(a&335544128)===a&&Vm(t,e)));break;case 5:Ol(e,a,t),e.flags&ql&&(e=e.stateNode,(a&335544128)===a&&Vm(t,e));break;case 3:case 4:var l=Va;Va=pn(e.stateNode.containerInfo),Ol(e,a,t),Va=l;break;case 22:e.memoizedState===null&&(l=e.alternate,l!==null&&l.memoizedState!==null?(l=ql,ql=16777216,Ol(e,a,t),ql=l):Ol(e,a,t));break;case 30:if((e.flags&ql)!==0&&(l=e.memoizedProps.name,l!=null&&l!=="auto")){var u=e.stateNode;u.paired=null,xa===null&&(xa=new Map),xa.set(l,u)}Ol(e,a,t);break;default:Ol(e,a,t)}}function nx(e){var a=e.alternate;if(a!==null&&(e=a.child,e!==null)){a.child=null;do a=e.sibling,e.sibling=null,e=a;while(e!==null)}}function Oo(e){var a=e.deletions;if((e.flags&16)!==0){if(a!==null)for(var t=0;t<a.length;t++){var l=a[t];ze=l,rx(l,e)}nx(e)}if(e.subtreeFlags&10256)for(e=e.child;e!==null;)fx(e),e=e.sibling}function fx(e){switch(e.tag){case 0:case 11:case 15:Oo(e),e.flags&2048&&gl(9,e,e.return);break;case 3:Oo(e);break;case 12:Oo(e);break;case 22:var a=e.stateNode;e.memoizedState!==null&&a._visibility&2&&(e.return===null||e.return.tag!==13)?(a._visibility&=-3,Gf(e)):Oo(e);break;default:Oo(e)}}function Gf(e){var a=e.deletions;if((e.flags&16)!==0){if(a!==null)for(var t=0;t<a.length;t++){var l=a[t];ze=l,rx(l,e)}nx(e)}for(e=e.child;e!==null;){switch(a=e,a.tag){case 0:case 11:case 15:gl(8,a,a.return),Gf(a);break;case 22:t=a.stateNode,t._visibility&2&&(t._visibility&=-3,Gf(a));break;default:Gf(a)}e=e.sibling}}function rx(e,a){for(;ze!==null;){var t=ze;switch(t.tag){case 0:case 11:case 15:gl(8,t,a);break;case 23:case 22:if(t.memoizedState!==null&&t.memoizedState.cachePool!==null){var l=t.memoizedState.cachePool.pool;l!=null&&l.refCount++}break;case 24:bn(t.memoizedState.cache)}if(l=t.child,l!==null)l.return=t,ze=l;else e:for(t=e;ze!==null;){l=ze;var u=l.sibling,o=l.return;if(Jh(l),l===t){ze=null;break e}if(u!==null){u.return=o,ze=u;break e}ze=o}}}var ev={getCacheForType:function(e){var a=Fe(we),t=a.data.get(e);return t===void 0&&(t=e(),a.data.set(e,t)),t},cacheSignal:function(){return Fe(we).controller.signal}},av=typeof WeakMap=="function"?WeakMap:Map,K=0,ne=null,G=null,V=0,ae=0,ma=null,$t=!1,co=!1,Zs=!1,Bt=0,ye=0,hl=0,Pl=0,hr=0,La=0,Wu=0,Wo=null,na=null,Gd=!1,Hr=0,ix=0,xr=1/0,Lr=null,rl=null,he=0,Ya=null,Jl=null,it=0,Pd=0,Vd=null,dx=null,Xu=null,Yu=null,ju=null,$o=0,Pf=null;function Sa(){return(K&2)!==0&&V!==0?V&-V:z.T!==null?Ks():mg()}function sx(){if(La===0)if((V&536870912)===0||_){var e=sf;sf<<=1,(sf&3932160)===0&&(sf=262144),La=e}else La=536870912;return e=Xe.current,e!==null&&(e.flags|=32),La}function $u(e,a){if(a!=null){var t=e.stateNode,l=t.ref;l===null&&(l=t.ref=Rx(Tt(e.memoizedProps,t))),Yu===null&&(Yu=[]),Yu.push(a.bind(null,l))}}function ia(e,a,t){(e===ne&&(ae===2||ae===9)||e.cancelPendingCommit!==null)&&(eo(e,0),el(e,V,La,!1)),yn(e,t),((K&2)===0||e!==ne)&&(e===ne&&((K&2)===0&&(Pl|=t),ye===4&&el(e,V,La,!1)),ct(e))}function cx(e,a,t){if((K&6)!==0)throw Error(y(327));var l=!t&&(a&127)===0&&(a&e.expiredLanes)===0||vn(e,a),u=l?uv(e,a):Gi(e,a,!0),o=l;do{if(u===0){co&&!l&&el(e,a,0,!1);break}else{if(t=e.current.alternate,o&&!tv(t)){u=Gi(e,a,!1),o=!1;continue}if(u===2){if(o=a,e.errorRecoveryDisabledLanes&o)var n=0;else n=e.pendingLanes&-536870913,n=n!==0?n:n&536870912?536870912:0;if(n!==0){a=n;e:{var f=e;u=Wo;var r=f.current.memoizedState.isDehydrated;if(r&&(eo(f,n).flags|=256),n=Gi(f,n,!1),n!==2&&n!==6){if(Zs&&!r){f.errorRecoveryDisabledLanes|=o,Pl|=o,u=4;break e}o=na,na=u,o!==null&&(na===null?na=o:na.push.apply(na,o))}u=n}if(o=!1,u!==2)continue}}if(u===1){eo(e,0),el(e,a,0,!0);break}e:{switch(l=e,o=u,o){case 0:case 1:throw Error(y(345));case 4:if((a&4194048)!==a&&(a&62914560)!==a)break;case 6:el(l,a,La,!$t);break e;case 2:na=null;break;case 3:case 5:break;default:throw Error(y(329))}if((a&62914560)===a&&(u=Hr+300-va(),10<u)){if(el(l,a,La,!$t),Ir(l,0,!0)!==0)break e;it=a,l.timeoutHandle=Ws(vm.bind(null,l,t,na,Lr,Gd,a,La,Pl,Wu,$t,o,"Throttled",-0,0),u);break e}vm(l,t,na,Lr,Gd,a,La,Pl,Wu,$t,o,null,-0,0)}}break}while(!0);ct(e)}function vm(e,a,t,l,u,o,n,f,r,i,p,h,s,c){e.timeoutHandle=-1;var v=a.subtreeFlags,b=(o&335544064)===o;if(h=null,(b||v&8192||(v&16785408)===16785408)&&(h={stylesheets:null,count:0,imgCount:0,imgBytes:0,suspenseyImages:[],waitingForImages:!0,waitingForViewTransition:!1,unsuspend:ot},xa=null,ox(a,o,h),b&&(v=h,b=e.containerInfo,b=(b.nodeType===9?b:b.ownerDocument).__reactViewTransition,b!=null&&(v.count++,v.waitingForViewTransition=!0,v=mn.bind(v),b.finished.then(v,v))),v=(o&62914560)===o?Hr-va():(o&4194048)===o?ix-va():0,v=uy(h,v),v!==null)){it=o,e.cancelPendingCommit=v(Cm.bind(null,e,a,o,t,l,u,n,f,r,i,p,h,null,s,c)),el(e,o,n,!i);return}Cm(e,a,o,t,l,u,n,f,r,i,p,h)}function tv(e){for(var a=e;;){var t=a.tag;if((t===0||t===11||t===15)&&a.flags&16384&&(t=a.updateQueue,t!==null&&(t=t.stores,t!==null)))for(var l=0;l<t.length;l++){var u=t[l],o=u.getSnapshot;u=u.value;try{if(!ba(o(),u))return!1}catch{return!1}}if(t=a.child,a.subtreeFlags&16384&&t!==null)t.return=a,a=t;else{if(a===e)break;for(;a.sibling===null;){if(a.return===null||a.return===e)return!0;a=a.return}a.sibling.return=a.return,a=a.sibling}}return!0}function el(e,a,t,l){a=ig(e,a),a&=~hr,a&=~Pl,e.suspendedLanes|=a,e.pingedLanes&=~a,l&&(e.warmLanes|=a),l=e.expirationTimes;for(var u=a;0<u;){var o=31-Ca(u),n=1<<o;l[o]=-1,u&=~n}t!==0&&sg(e,t,a)}function Nr(){return(K&6)===0?(An(0,!1),!1):!0}function Qs(){if(G!==null){if(ae===0)var e=G.return;else e=G,bt=tu=null,Rs(e),Gu=null,nn=0,e=G;for(;e!==null;)_h(e.alternate,e),e=e.return;G=null}}function eo(e,a){var t=e.timeoutHandle;return t!==-1&&(e.timeoutHandle=-1,Iv(t)),t=e.cancelPendingCommit,t!==null&&(e.cancelPendingCommit=null,t()),it=0,Qs(),ne=e,G=t=It(e.current,null),V=a,ae=0,ma=null,$t=!1,co=vn(e,a),Zs=!1,Wu=La=hr=Pl=hl=ye=0,na=Wo=null,Gd=!1,Bt=ig(e,a),Mr(),t}function px(e,a){N=null,z.H=dr,a===io||a===Rr?(a=Yp(),ae=3):a===Is?(a=Yp(),ae=4):ae=a===_s?8:a!==null&&typeof a=="object"&&typeof a.then=="function"?6:1,ma=a,G===null&&(ye=1,sr(e,Oa(a,e.current)))}function mx(){var e=Xe.current;return e===null?!0:(V&4194048)===V?Qe===null:(V&62914560)===V||(V&536870912)!==0?e===Qe:!1}function gx(){var e=z.H;return z.H=dr,e===null?dr:e}function hx(){var e=z.A;return z.A=ev,e}function vr(){ye=4,$t||(V&4194048)!==V&&Xe.current!==null||(co=!0),(hl&134217727)===0&&(Pl&134217727)===0||ne===null||el(ne,V,La,!1)}function Gi(e,a,t){var l=K;K|=2;var u=gx(),o=hx();(ne!==e||V!==a)&&(Lr=null,eo(e,a)),a=!1;var n=ye;e:do try{if(ae!==0&&G!==null){var f=G,r=ma;switch(ae){case 8:Qs(),n=6;break e;case 3:case 2:case 9:case 6:Xe.current===null&&(a=!0);var i=ae;if(ae=0,ma=null,Uu(e,f,r,i),t&&co){n=0;break e}break;default:i=ae,ae=0,ma=null,Uu(e,f,r,i)}}lv(),n=ye;break}catch(p){px(e,p)}while(!0);return a&&e.shellSuspendCounter++,bt=tu=null,K=l,z.H=u,z.A=o,G===null&&(ne=null,V=0,Mr()),n}function lv(){for(;G!==null;)xx(G)}function uv(e,a){var t=K;K|=2;var l=gx(),u=hx();ne!==e||V!==a?(Lr=null,xr=va()+500,eo(e,a)):co=vn(e,a);e:do try{if(ae!==0&&G!==null){a=G;var o=ma;a:switch(ae){case 1:ae=0,ma=null,Uu(e,a,o,1);break;case 2:case 9:if(Xp(o)){ae=0,ma=null,ym(a);break}a=function(){ae!==2&&ae!==9||ne!==e||(ae=7),ct(e)},o.then(a,a);break e;case 3:ae=7;break e;case 4:ae=5;break e;case 7:Xp(o)?(ae=0,ma=null,ym(a)):(ae=0,ma=null,Uu(e,a,o,7));break;case 5:var n=null;switch(G.tag){case 26:n=G.memoizedState;case 5:case 27:var f=G;if(n?Gx(n):f.stateNode.complete){ae=0,ma=null;var r=f.sibling;if(r!==null)G=r;else{var i=f.return;i!==null?(G=i,_r(i)):G=null}break a}}ae=0,ma=null,Uu(e,a,o,5);break;case 6:ae=0,ma=null,Uu(e,a,o,6);break;case 8:Qs(),ye=6;break e;default:throw Error(y(462))}}ov();break}catch(p){px(e,p)}while(!0);return bt=tu=null,z.H=l,z.A=u,K=t,G!==null?0:(ne=null,V=0,Mr(),ye)}function ov(){for(;G!==null&&!S0();)xx(G)}function xx(e){var a=Nh(e.alternate,e,Bt);e.memoizedProps=e.pendingProps,a===null?_r(e):G=a}function ym(e){var a=e,t=a.alternate;switch(a.tag){case 15:case 0:a=rm(t,a,a.pendingProps,a.type,void 0,V);break;case 11:a=rm(t,a,a.pendingProps,a.type.render,a.ref,V);break;case 5:Rs(a);var l=a;l===Ue&&(_?(lr(l),l.tag===5&&l.stateNode!=null&&(ce=l.stateNode)):(lr(l),_=!0));default:_h(t,a),a=G=Fg(a,Bt),a=Nh(t,a,Bt)}e.memoizedProps=e.pendingProps,a===null?_r(e):G=a}function Uu(e,a,t,l){bt=tu=null,Rs(a),Gu=null,nn=0;var u=a.return;try{if(Y1(e,u,a,t,V)){ye=1,sr(e,Oa(t,e.current)),G=null;return}}catch(o){if(u!==null)throw G=u,o;ye=1,sr(e,Oa(t,e.current)),G=null;return}a.flags&32768?(_||l===1?e=!0:co||(V&536870912)!==0?e=!1:($t=e=!0,(l===2||l===9||l===3||l===6)&&(l=Xe.current,l!==null&&l.tag===13&&(l.flags|=16384))),Lx(a,e)):_r(a)}function _r(e){var a=e;do{if((a.flags&32768)!==0){Lx(a,$t);return}e=a.return;var t=K1(a.alternate,a,Bt);if(t!==null){G=t;return}if(a=a.sibling,a!==null){G=a;return}G=a=e}while(a!==null);ye===0&&(ye=5)}function Lx(e,a){do{var t=J1(e.alternate,e);if(t!==null){t.flags&=32767,G=t;return}if(t=e.return,t!==null&&(t.flags|=32768,t.subtreeFlags=0,t.deletions=null),!a&&(e=e.sibling,e!==null)){G=e;return}G=e=t}while(e!==null);ye=6,G=null}function Cm(e,a,t,l,u,o,n,f,r,i,p,h){e.cancelPendingCommit=null;do Fr();while(he!==0);if((K&6)!==0)throw Error(y(327));if(a!==null){if(a===e.current)throw Error(y(177));e===ne&&(G=ne=null,V=0),Jl=a,Ya=e,it=t,Vd=u,dx=l,nv(e,a,t,n,f,r,h)}}function nv(e,a,t,l,u,o,n){var f=a.lanes|a.childLanes;if(Pd=f,f|=Ls,R0(e,t,f,l,u,o),Yu=null,(t&335544064)===t?(ju=E1(e),l=10262):(ju=null,l=10256),(a.subtreeFlags&l)!==0||(a.flags&l)!==0?(e.callbackNode=null,e.callbackPriority=0,cv(Wf,function(){return Zd(),null})):(e.callbackNode=null,e.callbackPriority=0),mr=!1,l=(a.flags&13878)!==0,(a.subtreeFlags&13878)!==0||l){l=z.T,z.T=null,u=J.p,J.p=2,o=K,K|=4;try{W1(e,a,t)}finally{K=o,J.p=u,z.T=l}}he=1,mr?Xu=Dv(n,e.containerInfo,ju,Xd,Yd,rv,jd,Zd,fv,null,null):(Xd(),Yd(),jd())}function fv(e){if(he!==0){var a=Ya.onRecoverableError;a(e,{componentStack:null})}}function rv(){he===3&&(he=0,lx(Jl,Ya),he=4)}function Xd(){if(he===1){he=0;var e=Ya,a=Jl,t=it,l=(a.flags&13878)!==0;if((a.subtreeFlags&13878)!==0||l){l=z.T,z.T=null;var u=J.p;J.p=2;var o=K;K|=4;try{_o=gr=!1,ax(a,e,t),t=Wd;var n=Og(e.containerInfo),f=t.focusedElem,r=t.selectionRange;if(n!==f&&f&&f.ownerDocument&&Rg(f.ownerDocument.documentElement,f)){if(r!==null&&xs(f)){var i=r.start,p=r.end;if(p===void 0&&(p=i),"selectionStart"in f)f.selectionStart=i,f.selectionEnd=Math.min(p,f.value.length);else{var h=f.ownerDocument||document,s=h&&h.defaultView||window;if(s.getSelection){var c=s.getSelection(),v=f.textContent.length,b=Math.min(r.start,v),D=r.end===void 0?b:Math.min(r.end,v);!c.extend&&b>D&&(n=D,D=b,b=n);var m=Up(f,b),d=Up(f,D);if(m&&d&&(c.rangeCount!==1||c.anchorNode!==m.node||c.anchorOffset!==m.offset||c.focusNode!==d.node||c.focusOffset!==d.offset)){var g=h.createRange();g.setStart(m.node,m.offset),c.removeAllRanges(),b>D?(c.addRange(g),c.extend(d.node,d.offset)):(g.setEnd(d.node,d.offset),c.addRange(g))}}}}for(h=[],c=f;c=c.parentNode;)c.nodeType===1&&h.push({element:c,left:c.scrollLeft,top:c.scrollTop});for(typeof f.focus=="function"&&f.focus(),f=0;f<h.length;f++){var x=h[f];x.element.scrollLeft=x.left,x.element.scrollTop=x.top}}oo=!!Jd,Wd=Jd=null}finally{K=o,J.p=u,z.T=l}}e.current=a,he=2}}function Yd(){if(he===2){he=0;var e=Ya,a=Jl,t=(a.flags&8772)!==0;if((a.subtreeFlags&8772)!==0||t){t=z.T,z.T=null;var l=J.p;J.p=2;var u=K;K|=4;try{Qh(e,a.alternate,a)}finally{K=u,J.p=l,z.T=t}}he=3}}function jd(){if(he===4||he===3){he=0;var e=Xu;Xu=null,b0();var a=Ya,t=Jl,l=it,u=dx,o=(l&335544064)===l?10262:10256;if((t.subtreeFlags&o)!==0||(t.flags&o)!==0?he=5:(he=0,Jl=Ya=null,vx(a,a.pendingLanes)),o=a.pendingLanes,o===0&&(rl=null),ss(l),t=t.stateNode,ya&&typeof ya.onCommitFiberRoot=="function")try{ya.onCommitFiberRoot(Ln,t,void 0,(t.current.flags&128)===128)}catch{}if(u!==null){t=z.T,o=J.p,J.p=2,z.T=null;try{for(var n=a.onRecoverableError,f=0;f<u.length;f++){var r=u[f];n(r.value,{componentStack:r.stack})}}finally{z.T=t,J.p=o}}if(u=Yu,n=ju,ju=null,u!==null&&(Yu=null,n===null&&(n=[]),e!==null))for(r=0;r<u.length;r++)t=(0,u[r])(n),t!==void 0&&e.finished.finally(t);(it&3)!==0&&Fr(),ct(a),o=a.pendingLanes,(l&261930)!==0&&(o&42)!==0?a===Pf?$o++:($o=0,Pf=a):($o=0,Pf=null),An(0,!1)}}function vx(e,a){(e.pooledCacheLanes&=a)===0&&(a=e.pooledCache,a!=null&&(e.pooledCache=null,bn(a)))}function Fr(){return Xu!==null&&(Xu.skipTransition(),Xu=null),Xd(),Yd(),jd(),Zd()}function Zd(){if(he!==5)return!1;var e=Ya,a=Pd;Pd=0;var t=ss(it),l=z.T,u=J.p;try{J.p=32>t?32:t,z.T=null,t=Vd,Vd=null;var o=Ya,n=it;if(he=0,Jl=Ya=null,it=0,(K&6)!==0)throw Error(y(331));var f=K;if(K|=4,fx(o.current),ux(o,o.current,n,t),K=f,An(0,!1),ya&&typeof ya.onPostCommitFiberRoot=="function")try{ya.onPostCommitFiberRoot(Ln,o)}catch{}return!0}finally{J.p=u,z.T=l,vx(e,a)}}function Sm(e,a,t){a=Oa(t,a),a=Td(e.stateNode,a,2),e=ol(e,a,2),e!==null&&(yn(e,2),ct(e))}function le(e,a,t){if(e.tag===3)Sm(e,e,t);else for(;a!==null;){if(a.tag===3){Sm(a,e,t);break}else if(a.tag===1){var l=a.stateNode;if(typeof a.type.getDerivedStateFromError=="function"||typeof l.componentDidCatch=="function"&&(rl===null||!rl.has(l))){e=Oa(t,e),t=Eh(2),l=ol(a,t,2),l!==null&&(zh(t,l,a,e),yn(l,2),ct(l));break}}a=a.return}}function Pi(e,a,t){var l=e.pingCache;if(l===null){l=e.pingCache=new av;var u=new Set;l.set(a,u)}else u=l.get(a),u===void 0&&(u=new Set,l.set(a,u));u.has(t)||(Zs=!0,u.add(t),e=iv.bind(null,e,a,t),a.then(e,e))}function iv(e,a,t){var l=e.pingCache;l!==null&&l.delete(a),e.pingedLanes|=e.suspendedLanes&t,e.warmLanes&=~t,ne===e&&(V&t)===t&&((ye===4||ye===3&&(V&62914560)===V&&300>va()-Hr)&&(K&2)===0?eo(e,0):hr|=t,Wu===V&&(Wu=0)),ct(e)}function yx(e,a){a===0&&(a=dg()),e=au(e,a),e!==null&&(yn(e,a),ct(e))}function dv(e){var a=e.memoizedState,t=0;a!==null&&(t=a.retryLane),yx(e,t)}function sv(e,a){var t=0;switch(e.tag){case 31:case 13:var l=e.stateNode,u=e.memoizedState;u!==null&&(t=u.retryLane);break;case 19:l=e.stateNode;break;case 22:l=e.stateNode._retryCache;break;default:throw Error(y(314))}l!==null&&l.delete(a),yx(e,t)}function cv(e,a){return is(e,a)}var ao=null,wu=null,Qd=!1,yr=!1,Vi=!1,al=0;function ct(e){e!==wu&&e.next===null&&(wu===null?ao=wu=e:wu=wu.next=e),yr=!0,Qd||(Qd=!0,mv())}function An(e,a){if(!Vi&&yr){Vi=!0;do for(var t=!1,l=ao;l!==null;){if(!a)if(e!==0){var u=l.pendingLanes;if(u===0)var o=0;else{var n=l.suspendedLanes,f=l.pingedLanes;o=(1<<31-Ca(42|e)+1)-1,o&=u&~(n&~f),o=o&201326741?o&201326741|1:o?o|2:0}o!==0&&(t=!0,bm(l,o))}else o=V,o=Ir(l,l===ne?o:0,l.cancelPendingCommit!==null||l.timeoutHandle!==-1),(o&3)===0||vn(l,o)||(t=!0,bm(l,o));l=l.next}while(t);Vi=!1}}function pv(){Cx()}function Cx(){yr=Qd=!1;var e=0;al!==0&&bv()&&(e=al);for(var a=va(),t=null,l=ao;l!==null;){var u=l.next,o=Sx(l,a);o===0?(l.next=null,t===null?ao=u:t.next=u,u===null&&(wu=t)):(t=l,(e!==0||(o&3)!==0)&&(yr=!0)),l=u}he!==0&&he!==5||An(e,!1),al!==0&&(al=0)}function Sx(e,a){for(var t=e.suspendedLanes,l=e.pingedLanes,u=e.expirationTimes,o=e.pendingLanes&-62914561;0<o;){var n=31-Ca(o),f=1<<n,r=u[n];r===-1?((f&t)===0||(f&l)!==0)&&(u[n]=B0(f,a)):r<=a&&(e.expiredLanes|=f),o&=~f}if(a=ne,t=V,t=Ir(e,e===a?t:0,e.cancelPendingCommit!==null||e.timeoutHandle!==-1),l=e.callbackNode,t===0||e===a&&(ae===2||ae===9)||e.cancelPendingCommit!==null)return l!==null&&l!==null&&Si(l),e.callbackNode=null,e.callbackPriority=0;if((t&3)===0||vn(e,t)){if(a=t&-t,a===e.callbackPriority)return a;switch(l!==null&&Si(l),ss(t)){case 2:case 8:t=fg;break;case 32:t=Wf;break;case 268435456:t=rg;break;default:t=Wf}return l=bx.bind(null,e),t=is(t,l),e.callbackPriority=a,e.callbackNode=t,a}return l!==null&&l!==null&&Si(l),e.callbackPriority=2,e.callbackNode=null,2}function bx(e,a){if(he!==0&&he!==5)return e.callbackNode=null,e.callbackPriority=0,null;var t=e.callbackNode;if(Fr()&&e.callbackNode!==t)return null;var l=V;return l=Ir(e,e===ne?l:0,e.cancelPendingCommit!==null||e.timeoutHandle!==-1),l===0?null:(cx(e,l,a),Sx(e,va()),e.callbackNode!=null&&e.callbackNode===t?bx.bind(null,e):null)}function bm(e,a){if(Fr())return null;cx(e,a,!0)}function mv(){wv(function(){(K&6)!==0?is(ng,pv):Cx()})}function Ks(){if(al===0){var e=jl;e===0&&(e=df,df<<=1,(df&261888)===0&&(df=256)),al=e}return al}function Im(e){return e==null||typeof e=="symbol"||typeof e=="boolean"?null:typeof e=="function"?e:Bf(e)}function gv(e,a,t,l,u){if(a==="submit"&&t&&t.stateNode===u){var o=Im((u[sa]||null).action),n=l.submitter;n&&(a=(a=n[sa]||null)?Im(a.formAction):n.getAttribute("formAction"),a!==null&&(o=a,n=null));var f=new Ar("action","action",null,l,u);e.push({event:f,listeners:[{instance:null,listener:function(){if(l.defaultPrevented){if(al!==0){var r=new FormData(u,n);wd(t,{pending:!0,data:r,method:u.method,action:o},null,r)}}else typeof o=="function"&&(f.preventDefault(),r=new FormData(u,n),wd(t,{pending:!0,data:r,method:u.method,action:o},o,r))},currentTarget:u}]})}}for(wf=0;wf<md.length;wf++)Af=md[wf],wm=Af.toLowerCase(),Am=Af[0].toUpperCase()+Af.slice(1),ja(wm,"on"+Am);var Af,wm,Am,wf;ja(zg,"onAnimationEnd");ja(qg,"onAnimationIteration");ja(Ug,"onAnimationStart");ja("dblclick","onDoubleClick");ja("focusin","onFocus");ja("focusout","onBlur");ja(A1,"onTransitionRun");ja(T1,"onTransitionStart");ja(k1,"onTransitionCancel");ja(Hg,"onTransitionEnd");Qu("onMouseEnter",["mouseout","mouseover"]);Qu("onMouseLeave",["mouseout","mouseover"]);Qu("onPointerEnter",["pointerout","pointerover"]);Qu("onPointerLeave",["pointerout","pointerover"]);$l("onChange","change click focusin focusout input keydown keyup selectionchange".split(" "));$l("onSelect","focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));$l("onBeforeInput",["compositionend","keypress","textInput","paste"]);$l("onCompositionEnd","compositionend focusout keydown keypress keyup mousedown".split(" "));$l("onCompositionStart","compositionstart focusout keydown keypress keyup mousedown".split(" "));$l("onCompositionUpdate","compositionupdate focusout keydown keypress keyup mousedown".split(" "));var dn="abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "),hv=new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(dn));function Ix(e,a){a=(a&4)!==0;for(var t=0;t<e.length;t++){var l=e[t],u=l.event;l=l.listeners;e:{var o=void 0;if(a)for(var n=l.length-1;0<=n;n--){var f=l[n],r=f.instance,i=f.currentTarget;if(f=f.listener,r!==o&&u.isPropagationStopped())break e;o=f,u.currentTarget=i;try{o(u)}catch(p){er(p)}u.currentTarget=null,o=r}else for(n=0;n<l.length;n++){if(f=l[n],r=f.instance,i=f.currentTarget,f=f.listener,r!==o&&u.isPropagationStopped())break e;o=f,u.currentTarget=i;try{o(u)}catch(p){er(p)}u.currentTarget=null,o=r}}}}function F(e,a){var t=a[yp];t===void 0&&(t=a[yp]=new Set);var l=e+"__bubble";t.has(l)||(wx(a,e,2,!1),t.add(l))}function Xi(e,a,t){var l=0;a&&(l|=4),wx(t,e,l,a)}var Tf="_reactListening"+Math.random().toString(36).slice(2);function Js(e){if(!e[Tf]){e[Tf]=!0,hg.forEach(function(t){t!=="selectionchange"&&(hv.has(t)||Xi(t,!1,e),Xi(t,!0,e))});var a=e.nodeType===9?e:e.ownerDocument;a===null||a[Tf]||(a[Tf]=!0,Xi("selectionchange",!1,a))}}function wx(e,a,t,l){switch(Qx(a)){case 2:var u=ry;break;case 8:u=iy;break;default:u=uc}t=u.bind(null,a,t,e),u=void 0,!dd||a!=="touchstart"&&a!=="touchmove"&&a!=="wheel"||(u=!0),l?u!==void 0?e.addEventListener(a,t,{capture:!0,passive:u}):e.addEventListener(a,t,!0):u!==void 0?e.addEventListener(a,t,{passive:u}):e.addEventListener(a,t,!1)}function Yi(e,a,t,l,u){var o=l;if((a&1)===0&&(a&2)===0&&l!==null)e:for(;;){if(l===null)return;var n=l.tag;if(n===3||n===4){var f=l.stateNode.containerInfo;if(f===u)break;if(n===4)for(n=l.return;n!==null;){var r=n.tag;if((r===3||r===4)&&n.stateNode.containerInfo===u)return;n=n.return}for(;f!==null;){if(n=Ul(f),n===null)return;if(r=n.tag,r===5||r===6||r===26||r===27){l=o=n;continue e}f=f.parentNode}}l=l.return}Ig(function(){var i=o,p=ps(t),h=[];e:{var s=Ng.get(e);if(s!==void 0){var c=Ar,v=e;switch(e){case"keypress":if(Of(t)===0)break e;case"keydown":case"keyup":c=t1;break;case"focusin":v="focus",c=ki;break;case"focusout":v="blur",c=ki;break;case"beforeblur":case"afterblur":c=ki;break;case"click":if(t.button===2)break e;case"auxclick":case"dblclick":case"mousedown":case"mousemove":case"mouseup":case"mouseout":case"mouseover":case"contextmenu":c=kp;break;case"drag":case"dragend":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"dragstart":case"drop":c=V0;break;case"touchcancel":case"touchend":case"touchmove":case"touchstart":c=f1;break;case zg:case qg:case Ug:c=j0;break;case Hg:c=i1;break;case"scroll":case"scrollend":c=G0;break;case"wheel":c=s1;break;case"copy":case"cut":case"paste":c=Q0;break;case"gotpointercapture":case"lostpointercapture":case"pointercancel":case"pointerdown":case"pointermove":case"pointerout":case"pointerover":case"pointerup":c=Dp;break;case"submit":c=o1;break;case"toggle":case"beforetoggle":c=p1}var b=(a&4)!==0,D=!b&&(e==="scroll"||e==="scrollend"),m=b?s!==null?s+"Capture":null:s;b=[];for(var d=i,g;d!==null;){var x=d;if(g=x.stateNode,x=x.tag,x!==5&&x!==26&&x!==27||g===null||m===null||(x=an(d,m),x!=null&&b.push(sn(d,x,g))),D)break;d=d.return}0<b.length&&(s=new c(s,v,null,t,p),h.push({event:s,listeners:b}))}}if((a&7)===0){e:{if(c=e==="mouseover"||e==="pointerover",s=e==="mouseout"||e==="pointerout",c&&t!==id&&(v=t.relatedTarget||t.fromElement)&&(Ul(v)||v[fo]))break e;(s||c)&&(v=p.window===p?p:(c=p.ownerDocument)?c.defaultView||c.parentWindow:window,s?(c=t.relatedTarget||t.toElement,s=i,c=c?Ul(c):null,c!==null&&(D=xn(c),b=c.tag,c!==D||b!==5&&b!==27&&b!==6)&&(c=null)):(s=null,c=i),s!==c&&(b=kp,x="onMouseLeave",m="onMouseEnter",d="mouse",(e==="pointerout"||e==="pointerover")&&(b=Dp,x="onPointerLeave",m="onPointerEnter",d="pointer"),D=s==null?v:Ho(s),g=c==null?v:Ho(c),v=new b(x,d+"leave",s,t,p),v.target=D,v.relatedTarget=g,x=null,Ul(p)===i&&(b=new b(m,d+"enter",c,t,p),b.target=g,b.relatedTarget=D,x=b),D=x,b=s&&c?Ji(s,c,xv):null,s!==null&&Tm(h,v,s,b,!1),c!==null&&D!==null&&Tm(h,D,c,b,!0)))}e:{if(s=i?Ho(i):window,c=s.nodeName&&s.nodeName.toLowerCase(),c==="select"||c==="input"&&s.type==="file")var w=Ep;else if(Op(s))if(Dg)w=b1;else{w=C1;var B=y1}else c=s.nodeName,!c||c.toLowerCase()!=="input"||s.type!=="checkbox"&&s.type!=="radio"?i&&cs(i.elementType)&&(w=Ep):w=S1;if(w&&(w=w(e,i))){Mg(h,w,t,p);break e}B&&B(e,s,i)}switch(B=i?Ho(i):window,e){case"focusin":(Op(B)||B.contentEditable==="true")&&(Bu=B,cd=i,Po=null);break;case"focusout":Po=cd=Bu=null;break;case"mousedown":pd=!0;break;case"contextmenu":case"mouseup":case"dragend":pd=!1,Hp(h,t,p);break;case"selectionchange":if(w1)break;case"keydown":case"keyup":Hp(h,t,p)}var T;if(hs)e:{switch(e){case"compositionstart":var I="onCompositionStart";break e;case"compositionend":I="onCompositionEnd";break e;case"compositionupdate":I="onCompositionUpdate";break e}I=void 0}else Du?Tg(e,t)&&(I="onCompositionEnd"):e==="keydown"&&t.keyCode===229&&(I="onCompositionStart");I&&(Ag&&t.locale!=="ko"&&(Du||I!=="onCompositionStart"?I==="onCompositionEnd"&&Du&&(T=wg()):(Jt=p,ms="value"in Jt?Jt.value:Jt.textContent,Du=!0)),B=Cr(i,I),0<B.length&&(I=new Mp(I,e,null,t,p),h.push({event:I,listeners:B}),T?I.data=T:(T=kg(t),T!==null&&(I.data=T)))),(T=g1?h1(e,t):x1(e,t))&&(I=Cr(i,"onBeforeInput"),0<I.length&&(B=new Mp("onBeforeInput","beforeinput",null,t,p),h.push({event:B,listeners:I}),B.data=T)),gv(h,e,i,t,p)}Ix(h,a)})}function sn(e,a,t){return{instance:e,listener:a,currentTarget:t}}function Cr(e,a){for(var t=a+"Capture",l=[];e!==null;){var u=e,o=u.stateNode;if(u=u.tag,u!==5&&u!==26&&u!==27||o===null||(u=an(e,t),u!=null&&l.unshift(sn(e,u,o)),u=an(e,a),u!=null&&l.push(sn(e,u,o))),e.tag===3)return l;e=e.return}return[]}function xv(e){if(e===null)return null;do e=e.return;while(e&&e.tag!==5&&e.tag!==27);return e||null}function Tm(e,a,t,l,u){for(var o=a._reactName,n=[];t!==null&&t!==l;){var f=t,r=f.alternate,i=f.stateNode;if(f=f.tag,r!==null&&r===l)break;f!==5&&f!==26&&f!==27||i===null||(r=i,u?(i=an(t,o),i!=null&&n.unshift(sn(t,i,r))):u||(i=an(t,o),i!=null&&n.push(sn(t,i,r)))),t=t.return}n.length!==0&&e.push({event:a,listeners:n})}var Lv=/\r\n?/g,vv=/\u0000|\uFFFD/g;function km(e){return(typeof e=="string"?e:""+e).replace(Lv,`
`).replace(vv,"")}function Ax(e,a){return a=km(a),km(e)===a}function te(e,a,t,l,u,o){switch(t){case"children":if(typeof l=="string")a==="body"||a==="textarea"&&l===""||Ku(e,l);else if(typeof l=="number"||typeof l=="bigint")a!=="body"&&Ku(e,""+l);else return;break;case"className":pf(e,"class",l);break;case"tabIndex":pf(e,"tabindex",l);break;case"dir":case"role":case"viewBox":case"width":case"height":pf(e,t,l);break;case"style":bg(e,l,o);return;case"data":if(a!=="object"){pf(e,"data",l);break}case"src":case"href":if(l===""&&(a!=="a"||t!=="href")){e.removeAttribute(t);break}if(l==null||typeof l=="function"||typeof l=="symbol"||typeof l=="boolean"){e.removeAttribute(t);break}l=Bf(l),e.setAttribute(t,l);break;case"action":case"formAction":if(typeof l=="function"){e.setAttribute(t,"javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");break}else typeof o=="function"&&(t==="formAction"?(a!=="input"&&te(e,a,"name",u.name,u,null),te(e,a,"formEncType",u.formEncType,u,null),te(e,a,"formMethod",u.formMethod,u,null),te(e,a,"formTarget",u.formTarget,u,null)):(te(e,a,"encType",u.encType,u,null),te(e,a,"method",u.method,u,null),te(e,a,"target",u.target,u,null)));if(l==null||typeof l=="symbol"||typeof l=="boolean"){e.removeAttribute(t);break}l=Bf(l),e.setAttribute(t,l);break;case"onClick":l!=null&&(e.onclick=ot);return;case"onScroll":l!=null&&F("scroll",e);return;case"onScrollEnd":l!=null&&F("scrollend",e);return;case"dangerouslySetInnerHTML":if(l!=null){if(typeof l!="object"||!("__html"in l))throw Error(y(61));if(t=l.__html,t!=null){if(u.children!=null)throw Error(y(60));o?.__html!==t&&(e.innerHTML=t)}}break;case"multiple":e.multiple=l&&typeof l!="function"&&typeof l!="symbol";break;case"muted":e.muted=l&&typeof l!="function"&&typeof l!="symbol";break;case"suppressContentEditableWarning":case"suppressHydrationWarning":case"defaultValue":case"defaultChecked":case"innerHTML":case"ref":break;case"autoFocus":break;case"xlinkHref":if(l==null||typeof l=="function"||typeof l=="boolean"||typeof l=="symbol"){e.removeAttribute("xlink:href");break}t=Bf(l),e.setAttributeNS("http://www.w3.org/1999/xlink","xlink:href",t);break;case"contentEditable":case"spellCheck":case"draggable":case"value":case"autoReverse":case"externalResourcesRequired":case"focusable":case"preserveAlpha":l!=null&&typeof l!="function"&&typeof l!="symbol"?e.setAttribute(t,l):e.removeAttribute(t);break;case"inert":case"allowFullScreen":case"async":case"autoPlay":case"controls":case"credentialless":case"default":case"defer":case"disabled":case"disablePictureInPicture":case"disableRemotePlayback":case"formNoValidate":case"hidden":case"loop":case"noModule":case"noValidate":case"open":case"playsInline":case"readOnly":case"required":case"reversed":case"scoped":case"seamless":case"itemScope":l&&typeof l!="function"&&typeof l!="symbol"?e.setAttribute(t,""):e.removeAttribute(t);break;case"capture":case"download":l===!0?e.setAttribute(t,""):l!==!1&&l!=null&&typeof l!="function"&&typeof l!="symbol"?e.setAttribute(t,l):e.removeAttribute(t);break;case"cols":case"rows":case"size":case"span":l!=null&&typeof l!="function"&&typeof l!="symbol"&&!isNaN(l)&&1<=l?e.setAttribute(t,l):e.removeAttribute(t);break;case"rowSpan":case"start":l==null||typeof l=="function"||typeof l=="symbol"||isNaN(l)?e.removeAttribute(t):e.setAttribute(t,l);break;case"popover":F("beforetoggle",e),F("toggle",e),Df(e,"popover",l);break;case"xlinkActuate":yt(e,"http://www.w3.org/1999/xlink","xlink:actuate",l);break;case"xlinkArcrole":yt(e,"http://www.w3.org/1999/xlink","xlink:arcrole",l);break;case"xlinkRole":yt(e,"http://www.w3.org/1999/xlink","xlink:role",l);break;case"xlinkShow":yt(e,"http://www.w3.org/1999/xlink","xlink:show",l);break;case"xlinkTitle":yt(e,"http://www.w3.org/1999/xlink","xlink:title",l);break;case"xlinkType":yt(e,"http://www.w3.org/1999/xlink","xlink:type",l);break;case"xmlBase":yt(e,"http://www.w3.org/XML/1998/namespace","xml:base",l);break;case"xmlLang":yt(e,"http://www.w3.org/XML/1998/namespace","xml:lang",l);break;case"xmlSpace":yt(e,"http://www.w3.org/XML/1998/namespace","xml:space",l);break;case"is":Df(e,"is",l);break;case"innerText":case"textContent":return;default:if(!(2<t.length)||t[0]!=="o"&&t[0]!=="O"||t[1]!=="n"&&t[1]!=="N")t=_0.get(t)||t,Df(e,t,l);else return}Q=!0}function Kd(e,a,t,l,u,o){switch(t){case"style":bg(e,l,o);return;case"dangerouslySetInnerHTML":if(l!=null){if(typeof l!="object"||!("__html"in l))throw Error(y(61));if(t=l.__html,t!=null){if(u.children!=null)throw Error(y(60));o?.__html!==t&&(e.innerHTML=t)}}break;case"children":if(typeof l=="string")Ku(e,l);else if(typeof l=="number"||typeof l=="bigint")Ku(e,""+l);else return;break;case"onScroll":l!=null&&F("scroll",e);return;case"onScrollEnd":l!=null&&F("scrollend",e);return;case"onClick":l!=null&&(e.onclick=ot);return;case"suppressContentEditableWarning":case"suppressHydrationWarning":case"innerHTML":case"ref":return;case"innerText":case"textContent":return;default:if(!xg.hasOwnProperty(t))e:{if(t[0]==="o"&&t[1]==="n"&&(u=t.endsWith("Capture"),o=t.slice(2,u?t.length-7:void 0),a=e[sa]||null,a=a!=null?a[t]:null,typeof a=="function"&&e.removeEventListener(o,a,u),typeof l=="function")){typeof a!="function"&&a!==null&&(t in e?e[t]=null:e.hasAttribute(t)&&e.removeAttribute(t)),e.addEventListener(o,l,u);break e}Q=!0,t in e?e[t]=l:l===!0?e.setAttribute(t,""):Df(e,t,l)}return}Q=!0}function Ve(e,a,t){switch(a){case"div":case"span":case"svg":case"path":case"a":case"g":case"p":case"li":break;case"img":F("error",e),F("load",e);var l=!1,u=!1,o;for(o in t)if(t.hasOwnProperty(o)){var n=t[o];if(n!=null)switch(o){case"src":l=!0;break;case"srcSet":u=!0;break;case"children":case"dangerouslySetInnerHTML":throw Error(y(137,a));default:te(e,a,o,n,t,null)}}u&&te(e,a,"srcSet",t.srcSet,t,null),l&&te(e,a,"src",t.src,t,null);return;case"input":F("invalid",e);var f=o=n=u=null,r=null,i=null;for(l in t)if(t.hasOwnProperty(l)){var p=t[l];if(p!=null)switch(l){case"name":u=p;break;case"type":n=p;break;case"checked":r=p;break;case"defaultChecked":i=p;break;case"value":o=p;break;case"defaultValue":f=p;break;case"children":case"dangerouslySetInnerHTML":if(p!=null)throw Error(y(137,a));break;default:te(e,a,l,p,t,null)}}yg(e,o,f,r,i,n,u,!1);return;case"select":F("invalid",e),l=n=o=null;for(u in t)if(t.hasOwnProperty(u)&&(f=t[u],f!=null))switch(u){case"value":o=f;break;case"defaultValue":n=f;break;case"multiple":l=f;default:te(e,a,u,f,t,null)}a=o,t=n,e.multiple=!!l,a!=null?Nu(e,!!l,a,!1):t!=null&&Nu(e,!!l,t,!0);return;case"textarea":F("invalid",e),o=u=l=null;for(n in t)if(t.hasOwnProperty(n)&&(f=t[n],f!=null))switch(n){case"value":l=f;break;case"defaultValue":u=f;break;case"children":o=f;break;case"dangerouslySetInnerHTML":if(f!=null)throw Error(y(91));break;default:te(e,a,n,f,t,null)}Sg(e,l,u,o);return;case"option":for(r in t)t.hasOwnProperty(r)&&(l=t[r],l!=null)&&(r==="selected"?e.selected=l&&typeof l!="function"&&typeof l!="symbol":te(e,a,r,l,t,null));return;case"dialog":F("beforetoggle",e),F("toggle",e),F("cancel",e),F("close",e);break;case"iframe":case"object":F("load",e);break;case"video":case"audio":for(l=0;l<dn.length;l++)F(dn[l],e);break;case"image":F("error",e),F("load",e);break;case"details":F("toggle",e);break;case"embed":case"source":case"link":F("error",e),F("load",e);case"area":case"base":case"br":case"col":case"hr":case"keygen":case"meta":case"param":case"track":case"wbr":case"menuitem":for(i in t)if(t.hasOwnProperty(i)&&(l=t[i],l!=null))switch(i){case"children":case"dangerouslySetInnerHTML":throw Error(y(137,a));default:te(e,a,i,l,t,null)}return;default:if(cs(a)){for(p in t)t.hasOwnProperty(p)&&(l=t[p],l!==void 0&&Kd(e,a,p,l,t,void 0));return}}for(f in t)t.hasOwnProperty(f)&&(l=t[f],l!=null&&te(e,a,f,l,t,null))}var yv={};function Cv(e,a,t,l){switch(a){case"div":case"span":case"svg":case"path":case"a":case"g":case"p":case"li":break;case"input":var u=null,o=null,n=null,f=null,r=null,i=null,p=null;for(c in t){var h=t[c];if(t.hasOwnProperty(c)&&h!=null)switch(c){case"checked":break;case"value":break;case"defaultValue":r=h;default:l.hasOwnProperty(c)||te(e,a,c,null,l,h)}}for(var s in l){var c=l[s];if(h=t[s],l.hasOwnProperty(s)&&(c!=null||h!=null))switch(s){case"type":c!==h&&(Q=!0),o=c;break;case"name":c!==h&&(Q=!0),u=c;break;case"checked":c!==h&&(Q=!0),i=c;break;case"defaultChecked":c!==h&&(Q=!0),p=c;break;case"value":c!==h&&(Q=!0),n=c;break;case"defaultValue":c!==h&&(Q=!0),f=c;break;case"children":case"dangerouslySetInnerHTML":if(c!=null)throw Error(y(137,a));break;default:c!==h&&te(e,a,s,c,l,h)}}rd(e,n,f,r,i,p,o,u);return;case"select":c=n=f=s=null;for(o in t)if(r=t[o],t.hasOwnProperty(o)&&r!=null)switch(o){case"value":break;case"multiple":c=r;default:l.hasOwnProperty(o)||te(e,a,o,null,l,r)}for(u in l)if(o=l[u],r=t[u],l.hasOwnProperty(u)&&(o!=null||r!=null))switch(u){case"value":o!==r&&(Q=!0),s=o;break;case"defaultValue":o!==r&&(Q=!0),f=o;break;case"multiple":o!==r&&(Q=!0),n=o;default:o!==r&&te(e,a,u,o,l,r)}a=f,t=n,l=c,s!=null?Nu(e,!!t,s,!1):!!l!=!!t&&(a!=null?Nu(e,!!t,a,!0):Nu(e,!!t,t?[]:"",!1));return;case"textarea":c=s=null;for(f in t)if(u=t[f],t.hasOwnProperty(f)&&u!=null&&!l.hasOwnProperty(f))switch(f){case"value":break;case"children":break;default:te(e,a,f,null,l,u)}for(n in l)if(u=l[n],o=t[n],l.hasOwnProperty(n)&&(u!=null||o!=null))switch(n){case"value":u!==o&&(Q=!0),s=u;break;case"defaultValue":u!==o&&(Q=!0),c=u;break;case"children":break;case"dangerouslySetInnerHTML":if(u!=null)throw Error(y(91));break;default:u!==o&&te(e,a,n,u,l,o)}Cg(e,s,c);return;case"option":for(var v in t)s=t[v],t.hasOwnProperty(v)&&s!=null&&!l.hasOwnProperty(v)&&(v==="selected"?e.selected=!1:te(e,a,v,null,l,s));for(r in l)s=l[r],c=t[r],l.hasOwnProperty(r)&&s!==c&&(s!=null||c!=null)&&(r==="selected"?(s!==c&&(Q=!0),e.selected=s&&typeof s!="function"&&typeof s!="symbol"):te(e,a,r,s,l,c));return;case"img":case"link":case"area":case"base":case"br":case"col":case"embed":case"hr":case"keygen":case"meta":case"param":case"source":case"track":case"wbr":case"menuitem":for(var b in t)s=t[b],t.hasOwnProperty(b)&&s!=null&&!l.hasOwnProperty(b)&&te(e,a,b,null,l,s);for(i in l)if(s=l[i],c=t[i],l.hasOwnProperty(i)&&s!==c&&(s!=null||c!=null))switch(i){case"children":case"dangerouslySetInnerHTML":if(s!=null)throw Error(y(137,a));break;default:te(e,a,i,s,l,c)}return;default:if(cs(a)){for(var D in t)s=t[D],t.hasOwnProperty(D)&&s!==void 0&&!l.hasOwnProperty(D)&&Kd(e,a,D,void 0,l,s);for(p in l)s=l[p],c=t[p],!l.hasOwnProperty(p)||s===c||s===void 0&&c===void 0||Kd(e,a,p,s,l,c);return}}for(var m in t)s=t[m],t.hasOwnProperty(m)&&s!=null&&!l.hasOwnProperty(m)&&te(e,a,m,null,l,s);for(h in l)s=l[h],c=t[h],!l.hasOwnProperty(h)||s===c||s==null&&c==null||te(e,a,h,s,l,c)}function Mm(e){switch(e){case"css":case"script":case"font":case"img":case"image":case"input":case"link":return!0;default:return!1}}function Sv(){if(typeof performance.getEntriesByType=="function"){for(var e=0,a=0,t=performance.getEntriesByType("resource"),l=0;l<t.length;l++){var u=t[l],o=u.transferSize,n=u.initiatorType,f=u.duration;if(o&&f&&Mm(n)){for(n=0,f=u.responseEnd,l+=1;l<t.length;l++){var r=t[l],i=r.startTime;if(i>f)break;var p=r.transferSize,h=r.initiatorType;p&&Mm(h)&&(r=r.responseEnd,n+=p*(r<f?1:(f-i)/(r-i)))}if(--l,a+=8*(o+n)/(u.duration/1e3),e++,10<e)break}}if(0<e)return a/e/1e6}return navigator.connection&&(e=navigator.connection.downlink,typeof e=="number")?e:5}var Jd=null,Wd=null;function cn(e){return e.nodeType===9?e:e.ownerDocument}function Dm(e){switch(e){case"http://www.w3.org/2000/svg":return 1;case"http://www.w3.org/1998/Math/MathML":return 2;default:return 0}}function Tx(e,a){if(e===0)switch(a){case"svg":return 1;case"math":return 2;default:return 0}return e===1&&a==="foreignObject"?0:e}function kx(e,a,t,l){return t=cn(t).createElement(e),t[_e]=l,t[sa]=a,Ve(t,e,a),qe(t),t}function $d(e,a){return e==="textarea"||e==="noscript"||typeof a.children=="string"||typeof a.children=="number"||typeof a.children=="bigint"||typeof a.dangerouslySetInnerHTML=="object"&&a.dangerouslySetInnerHTML!==null&&a.dangerouslySetInnerHTML.__html!=null}var ji=null;function bv(){var e=window.event;return e&&e.type==="popstate"?e===ji?!1:(ji=e,!0):(ji=null,!1)}var Ws=typeof setTimeout=="function"?setTimeout:void 0,Iv=typeof clearTimeout=="function"?clearTimeout:void 0,Bm=typeof Promise=="function"?Promise:void 0,Rm=typeof requestAnimationFrame=="function"?requestAnimationFrame:Ws,wv=typeof queueMicrotask=="function"?queueMicrotask:typeof Bm<"u"?function(e){return Bm.resolve(null).then(e).catch(Av)}:Ws;function Av(e){setTimeout(function(){throw e})}function Ll(e){return e==="head"}function Om(e,a){var t=a,l=0;do{var u=t.nextSibling;if(e.removeChild(t),u&&u.nodeType===8)if(t=u.data,t==="/$"||t==="/&"){if(l===0){e.removeChild(u),no(a);return}l--}else if(t==="$"||t==="$?"||t==="$~"||t==="$!"||t==="&")l++;else if(t==="html")Qi(e.ownerDocument.documentElement);else if(t==="head"){t=e.ownerDocument.head,Qi(t);for(var o=t.firstChild;o;){var n=o.nextSibling,f=o.nodeName;o[Cn]||f==="SCRIPT"||f==="STYLE"||f==="LINK"&&o.rel.toLowerCase()==="stylesheet"||t.removeChild(o),o=n}}else t==="body"&&Qi(e.ownerDocument.body);t=u}while(t);no(a)}function Em(e,a){var t=e;e=0;do{var l=t.nextSibling;if(t.nodeType===1?a?(t._stashedDisplay=t.style.display,t.style.display="none"):(t.style.display=t._stashedDisplay||"",t.getAttribute("style")===""&&t.removeAttribute("style")):t.nodeType===3&&(a?(t._stashedText=t.nodeValue,t.nodeValue=""):t.nodeValue=t._stashedText||""),l&&l.nodeType===8)if(t=l.data,t==="/$"){if(e===0)break;e--}else t!=="$"&&t!=="$?"&&t!=="$~"&&t!=="$!"||e++;t=l}while(t)}function Mx(e,a,t){if(a=CSS.escape(a)!==a?"r-"+btoa(a).replace(/=/g,""):a,e.style.viewTransitionName=a,t!=null&&(e.style.viewTransitionClass=t),t=getComputedStyle(e),t.display==="inline"){if(a=e.getClientRects(),a.length===1)var l=1;else for(var u=l=0;u<a.length;u++){var o=a[u];0<o.width&&0<o.height&&l++}l===1&&(e=e.style,e.display=a.length===1?"inline-block":"block",e.marginTop="-"+t.paddingTop,e.marginBottom="-"+t.paddingBottom)}}function Dx(e,a){e=e.style,a=a.style;var t=a!=null?a.hasOwnProperty("viewTransitionName")?a.viewTransitionName:a.hasOwnProperty("view-transition-name")?a["view-transition-name"]:null:null;e.viewTransitionName=t==null||typeof t=="boolean"?"":(""+t).trim(),t=a!=null?a.hasOwnProperty("viewTransitionClass")?a.viewTransitionClass:a.hasOwnProperty("view-transition-class")?a["view-transition-class"]:null:null,e.viewTransitionClass=t==null||typeof t=="boolean"?"":(""+t).trim(),e.display==="inline-block"&&(a==null?e.display=e.margin="":(t=a.display,e.display=t==null||typeof t=="boolean"?"":t,t=a.margin,t!=null?e.margin=t:(t=a.hasOwnProperty("marginTop")?a.marginTop:a["margin-top"],e.marginTop=t==null||typeof t=="boolean"?"":t,a=a.hasOwnProperty("marginBottom")?a.marginBottom:a["margin-bottom"],e.marginBottom=a==null||typeof a=="boolean"?"":a)))}function Bx(e,a,t){return t=t.ownerDocument.defaultView,{rect:e,abs:a.position==="absolute"||a.position==="fixed",clip:a.clipPath!=="none"||a.overflow!=="visible"||a.filter!=="none"||a.mask!=="none"||a.mask!=="none"||a.borderRadius!=="0px",view:0<=e.bottom&&0<=e.right&&e.top<=t.innerHeight&&e.left<=t.innerWidth}}function es(e){var a=e.getBoundingClientRect(),t=getComputedStyle(e);return Bx(a,t,e)}function Tv(e){var a=e.getBoundingClientRect();a=new DOMRect(a.x+2e4,a.y+2e4,a.width,a.height);var t=getComputedStyle(e);return Bx(a,t,e)}function kv(e){return e.documentElement.clientHeight}function Mv(e){this.addEventListener("load",e),this.addEventListener("error",e)}function Dv(e,a,t,l,u,o,n,f,r){var i=a.nodeType===9?a:a.ownerDocument;try{var p=i.startViewTransition({update:function(){var s=i.defaultView,c=s.navigation&&s.navigation.transition,v=i.fonts.status;l();var b=[];if(v==="loaded"&&(kv(i),i.fonts.status==="loading"&&b.push(i.fonts.ready)),v=b.length,e!==null)for(var D=e.suspenseyImages,m=0,d=0;d<D.length;d++){var g=D[d];if(!g.complete){var x=g.getBoundingClientRect();if(0<x.bottom&&0<x.right&&x.top<s.innerHeight&&x.left<s.innerWidth){if(m+=Px(g),m>Yf){b.length=v;break}g=new Promise(Mv.bind(g)),b.push(g)}}}if(0<b.length)return s=Promise.race([Promise.all(b),new Promise(function(w){return setTimeout(w,500)})]).then(u,u),(c?Promise.allSettled([c.finished,s]):s).then(o,o);if(u(),c)return c.finished.then(o,o);o()},types:t});i.__reactViewTransition=p;var h=[];return p.ready.then(function(){for(var s=i.documentElement.getAnimations({subtree:!0}),c=0;c<s.length;c++){var v=s[c],b=v.effect,D=b.pseudoElement;if(D!=null&&D.startsWith("::view-transition")){h.push(v),v=b.getKeyframes();for(var m=D=void 0,d=!0,g=0;g<v.length;g++){var x=v[g],w=x.width;if(D===void 0)D=w;else if(D!==w){d=!1;break}if(w=x.height,m===void 0)m=w;else if(m!==w){d=!1;break}delete x.width,delete x.height,x.transform==="none"&&delete x.transform}d&&D!==void 0&&m!==void 0&&(b.setKeyframes(v),d=getComputedStyle(b.target,b.pseudoElement),d.width!==D||d.height!==m)&&(d=v[0],d.width=D,d.height=m,d=v[v.length-1],d.width=D,d.height=m,b.setKeyframes(v))}}n()},function(s){i.__reactViewTransition===p&&(i.__reactViewTransition=null);try{typeof s=="object"&&s!==null&&s.name==="InvalidStateError"&&(s.message==="View transition was skipped because document visibility state is hidden."||s.message==="Skipping view transition because document visibility state has become hidden."||s.message==="Skipping view transition because viewport size changed."||s.message==="Transition was aborted because of invalid state")&&(s=null),s!==null&&r(s)}finally{l(),u(),n()}}),p.finished.finally(function(){for(var s=0;s<h.length;s++)h[s].cancel();i.__reactViewTransition===p&&(i.__reactViewTransition=null),f()}),p}catch{return l(),u(),n(),null}}function Hl(e,a){this._scope=document.documentElement,this._selector="::view-transition-"+e+"("+a+")"}Hl.prototype.animate=function(e,a){return a=typeof a=="number"?{duration:a}:fe({},a),a.pseudoElement=this._selector,this._scope.animate(e,a)};Hl.prototype.getAnimations=function(){for(var e=this._scope,a=this._selector,t=e.getAnimations({subtree:!0}),l=[],u=0;u<t.length;u++){var o=t[u].effect;o!==null&&o.target===e&&o.pseudoElement===a&&l.push(t[u])}return l};Hl.prototype.getComputedStyle=function(){return getComputedStyle(this._scope,this._selector)};function Rx(e){return{name:e,group:new Hl("group",e),imagePair:new Hl("image-pair",e),old:new Hl("old",e),new:new Hl("new",e)}}function Ia(e){this._fragmentFiber=e,this._observers=this._eventListeners=null}Ia.prototype.addEventListener=function(e,a,t){var l=null,u=null;if(!(t!=null&&typeof t!="boolean"&&(l=t.signal||null,l!==null&&l.aborted))){this._eventListeners===null&&(this._eventListeners=[]);var o=this._eventListeners;if(Ox(o,e,a,t)===-1){var n=this,f=a;t!=null&&typeof t!="boolean"&&t.once===!0&&(f=function(r){n.removeEventListener(e,a,t),typeof a=="function"?a.call(this,r):a.handleEvent(r)}),l!==null&&(u=n.removeEventListener.bind(n,e,a,t),l.addEventListener("abort",u,{once:!0}),u=l.removeEventListener.bind(l,"abort",u)),l=to(t),o.push({type:e,listener:a,optionsOrUseCapture:t,attachedListener:f,cleanup:u}),da(this._fragmentFiber.child,!1,Bv,e,f,l)}this._eventListeners=o}};function Bv(e,a,t,l){return Me(e).addEventListener(a,t,l),!1}Ia.prototype.removeEventListener=function(e,a,t){var l=this._eventListeners;if(l!==null&&(a=Ox(l,e,a,t),a!==-1)){var u=l[a];t=u.attachedListener;var o=u.cleanup;u=to(u.optionsOrUseCapture),da(this._fragmentFiber.child,!1,Rv,e,t,u),l.splice(a,1),o!==null&&o()}};function Rv(e,a,t,l){return Me(e).removeEventListener(a,t,l),!1}function to(e){return e!=null&&typeof e!="boolean"&&(e.once===!0||e.signal instanceof AbortSignal)?{capture:e.capture,passive:e.passive}:e}function zm(e){return e==null?"c=0":typeof e=="boolean"?"c="+(e?"1":"0"):"c="+(e.capture?"1":"0")}function Ox(e,a,t,l){if(e.length===0)return-1;l=zm(l);for(var u=0;u<e.length;u++){var o=e[u];if(o.type===a&&o.listener===t&&zm(o.optionsOrUseCapture)===l)return u}return-1}Ia.prototype.dispatchEvent=function(e){var a=Wl(this._fragmentFiber);if(a===null)return!0;a=Me(a);var t=this._eventListeners;if(t!==null&&0<t.length||!e.bubbles){var l=a.nodeType===9?a.createComment(""):document.createTextNode("");if(t)for(var u=0;u<t.length;u++){var o=t[u];l.addEventListener(o.type,o.attachedListener,to(o.optionsOrUseCapture))}if(a.appendChild(l),e=l.dispatchEvent(e),t)for(u=0;u<t.length;u++)o=t[u],l.removeEventListener(o.type,o.attachedListener,to(o.optionsOrUseCapture));return a.removeChild(l),e}return a.dispatchEvent(e)};Ia.prototype.focus=function(e){da(this._fragmentFiber.child,!0,Ex,e,void 0,void 0)};function Ex(e,a){return e.tag===6?!1:(e=Me(e),Vv(e,a))}Ia.prototype.focusLast=function(e){var a=[];da(this._fragmentFiber.child,!0,$s,a,void 0,void 0);for(var t=a.length-1;0<=t&&!Ex(a[t],e);t--);};function $s(e,a){return a.push(e),!1}Ia.prototype.blur=function(){var e=Wl(this._fragmentFiber);e!==null&&(e=Me(e),e=cn(e).activeElement,e!==null&&da(this._fragmentFiber.child,!1,Ov,e,void 0,void 0))};function Ov(e,a){return e.tag===6?!1:(e=Me(e),e===a||e.contains(a)?(a.blur(),!0):!1)}Ia.prototype.observeUsing=function(e){this._observers===null&&(this._observers=new Set),this._observers.add(e),da(this._fragmentFiber.child,!1,Ev,e,void 0,void 0)};function Ev(e,a){return e.tag===6||(e=Me(e),a.observe(e)),!1}Ia.prototype.unobserveUsing=function(e){var a=this._observers;if(a!==null&&a.has(e)){a.delete(e),da(this._fragmentFiber.child,!1,zv,e,void 0,void 0);for(var t=a=0;t<Xa.length;t++){var l=Xa[t];l.fragmentInstance===this&&l.observer===e?e.unobserve(l.instance):Xa[a++]=l}Xa.length=a}};function zv(e,a){return e.tag===6||(e=Me(e),a.unobserve(e)),!1}var Xa=[],Zi=!1;function qv(e,a,t){Xa.push({fragmentInstance:e,observer:a,instance:t}),Zi||(Zi=!0,Xv(function(){Zi=!1;var l=Xa;Xa=[];for(var u=0;u<l.length;u++){var o=l[u];o.observer.unobserve(o.instance)}}))}Ia.prototype.getClientRects=function(){var e=[];return da(this._fragmentFiber.child,!1,Uv,e,void 0,void 0),e};function Uv(e,a){if(e.tag===6){e=e.stateNode;var t=e.ownerDocument.createRange();t.selectNodeContents(e),a.push.apply(a,t.getClientRects())}else e=Me(e),a.push.apply(a,e.getClientRects());return!1}Ia.prototype.getRootNode=function(e){var a=Wl(this._fragmentFiber);return a===null?this:Me(a).getRootNode(e)};Ia.prototype.compareDocumentPosition=function(e){var a=Wl(this._fragmentFiber);if(a===null)return Node.DOCUMENT_POSITION_DISCONNECTED;var t=[];da(this._fragmentFiber.child,!1,$s,t,void 0,void 0);var l=Me(a);if(t.length===0){if(t=l,mp(this._fragmentFiber)){e:{for(a=this._fragmentFiber.return;a!==null;){if(a.tag===4){a=a.stateNode.containerInfo;break e}if(a.tag===3||a.tag===5||a.tag===27)break;a=a.return}a=null}a!=null&&(t=a)}a=this._fragmentFiber;var u=l=t.compareDocumentPosition(e);return t===e?u=Node.DOCUMENT_POSITION_CONTAINS:l&Node.DOCUMENT_POSITION_CONTAINED_BY&&(t=tg(a)[1],t===null?u=Node.DOCUMENT_POSITION_PRECEDING:(e=Me(t).compareDocumentPosition(e),u=e===0||e&Node.DOCUMENT_POSITION_FOLLOWING?Node.DOCUMENT_POSITION_FOLLOWING:Node.DOCUMENT_POSITION_PRECEDING)),u|=Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC}a=Me(t[0]),u=Me(t[t.length-1]);var o=mp(this._fragmentFiber)?a.parentElement:l;if(o==null)return Node.DOCUMENT_POSITION_DISCONNECTED;l=o.compareDocumentPosition(a)&Node.DOCUMENT_POSITION_CONTAINED_BY,o=o.compareDocumentPosition(u)&Node.DOCUMENT_POSITION_CONTAINED_BY;var n=a.compareDocumentPosition(e),f=u.compareDocumentPosition(e),r=n&Node.DOCUMENT_POSITION_CONTAINED_BY||f&Node.DOCUMENT_POSITION_CONTAINED_BY;return f=l&&o&&n&Node.DOCUMENT_POSITION_FOLLOWING&&f&Node.DOCUMENT_POSITION_PRECEDING,a=l&&a===e||o&&u===e||r||f?Node.DOCUMENT_POSITION_CONTAINED_BY:!l&&a===e||!o&&u===e?Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC:n,a&Node.DOCUMENT_POSITION_DISCONNECTED||a&Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC||Hv(a,this._fragmentFiber,t[0],t[t.length-1],e)?a:Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC};function Hv(e,a,t,l,u){var o=Ul(u);if(e&Node.DOCUMENT_POSITION_CONTAINED_BY){if(t=!!o)e:{for(;o!==null;){if(o.tag===7&&(o===a||o.alternate===a)){t=!0;break e}o=o.return}t=!1}return t}if(e&Node.DOCUMENT_POSITION_CONTAINS){if(o===null)return o=u.ownerDocument,u===o||u===o.documentElement||u===o.body;e:{for(o=a,a=Wl(a);o!==null;){if(!(o.tag!==5&&o.tag!==3&&o.tag!==27||o!==a&&o.alternate!==a)){o=!0;break e}o=o.return}o=!1}return o}return e&Node.DOCUMENT_POSITION_PRECEDING?((a=!!o)&&!(a=o===t)&&(a=Ji(t,o,gp),a===null?a=!1:(da(a,!0,m0,o,t),o=Au,Au=null,a=o!==null)),a):e&Node.DOCUMENT_POSITION_FOLLOWING?((a=!!o)&&!(a=o===l)&&(a=Ji(l,o,gp),a===null?a=!1:(da(a,!0,g0,o,l),o=Au,Ki=Au=null,a=o!==null)),a):!1}function qm(e,a){var t=e.ownerDocument.createRange();t.selectNodeContents(e),e=t.getBoundingClientRect(),window.scrollTo(window.scrollX+e.left,a?window.scrollY+e.top:window.scrollY+e.bottom-window.innerHeight)}Ia.prototype.scrollIntoView=function(e){if(typeof e=="object")throw Error(y(566));var a=[];da(this._fragmentFiber.child,!1,$s,a,void 0,void 0);var t=e!==!1;if(a.length===0){var l=tg(this._fragmentFiber);if(l=t?l[1]||l[0]||Wl(this._fragmentFiber):l[0]||l[1],l===null)return;if(l.tag===6){e=Me(l),qm(e,t);return}if(l=Me(l),l.nodeType!==9){if(l.nodeType===11){t="host"in l?l.host:null,t!==null&&t.scrollIntoView(e);return}l.scrollIntoView(e)}}for(l=t?a.length-1:0;l!==(t?-1:a.length);){var u=a[l];u.tag===6?(u=Me(u),qm(u,t)):Me(u).scrollIntoView(e),l+=t?-1:1}};function Nv(e,a){return e=Me(e),zx(e,a),!1}function zx(e,a){e.reactFragments==null&&(e.reactFragments=new Set),e.reactFragments.add(a)}function qx(e,a){var t=a._eventListeners;if(t!==null)for(var l=0;l<t.length;l++){var u=t[l];e.addEventListener(u.type,u.attachedListener,to(u.optionsOrUseCapture))}e.nodeType!==3&&(t=a._observers,t!==null&&t.forEach(function(o){for(var n=0,f=0;f<Xa.length;f++){var r=Xa[f];(r.fragmentInstance!==a||r.observer!==o||r.instance!==e)&&(Xa[n++]=r)}Xa.length=n,o.observe(e)}),zx(e,a))}function _v(e,a){var t=a._eventListeners;if(t!==null)for(var l=0;l<t.length;l++){var u=t[l];e.removeEventListener(u.type,u.attachedListener,to(u.optionsOrUseCapture))}e.nodeType!==3&&(t=a._observers,t!==null&&t.forEach(function(o){typeof o.rootMargin=="string"?qv(a,o,e):o.unobserve(e)}),e.reactFragments!=null&&e.reactFragments.delete(a))}function as(e){var a=e.firstChild;for(a&&a.nodeType===10&&(a=a.nextSibling);a;){var t=a;switch(a=a.nextSibling,t.nodeName){case"HTML":case"HEAD":case"BODY":as(t),wr(t);continue;case"SCRIPT":case"STYLE":continue;case"LINK":if(t.rel.toLowerCase()==="stylesheet")continue}e.removeChild(t)}}function Fv(e,a,t,l){for(;e.nodeType===1;){var u=t;if(e.nodeName.toLowerCase()!==a.toLowerCase()){if(!l&&(e.nodeName!=="INPUT"||e.type!=="hidden"))break}else if(l){if(!e[Cn])switch(a){case"meta":if(!e.hasAttribute("itemprop"))break;return e;case"link":if(o=e.getAttribute("rel"),o==="stylesheet"&&e.hasAttribute("data-precedence"))break;if(o!==u.rel||e.getAttribute("href")!==(u.href==null||u.href===""?null:u.href)||e.getAttribute("crossorigin")!==(u.crossOrigin==null?null:u.crossOrigin)||e.getAttribute("title")!==(u.title==null?null:u.title))break;return e;case"style":if(e.hasAttribute("data-precedence"))break;return e;case"script":if(o=e.getAttribute("src"),(o!==(u.src==null?null:u.src)||e.getAttribute("type")!==(u.type==null?null:u.type)||e.getAttribute("crossorigin")!==(u.crossOrigin==null?null:u.crossOrigin))&&o&&e.hasAttribute("async")&&!e.hasAttribute("itemprop"))break;return e;default:return e}}else if(a==="input"&&e.type==="hidden"){var o=u.name==null?null:""+u.name;if(u.type==="hidden"&&e.getAttribute("name")===o)return e}else return e;if(e=za(e.nextSibling),e===null)break}return null}function Gv(e,a,t){if(a==="")return null;for(;e.nodeType!==3;)if((e.nodeType!==1||e.nodeName!=="INPUT"||e.type!=="hidden")&&!t||(e=za(e.nextSibling),e===null))return null;return e}function Ux(e,a){for(;e.nodeType!==8;)if((e.nodeType!==1||e.nodeName!=="INPUT"||e.type!=="hidden")&&!a||(e=za(e.nextSibling),e===null))return null;return e}function ts(e){return e.data==="$?"||e.data==="$~"}function ec(e){return e.data==="$!"||e.data==="$?"&&e.ownerDocument.readyState!=="loading"}function Pv(e,a){var t=e.ownerDocument;if(e.data==="$~")e._reactRetry=a;else if(e.data!=="$?"||t.readyState!=="loading")a();else{var l=function(){a(),t.removeEventListener("DOMContentLoaded",l)};t.addEventListener("DOMContentLoaded",l),e._reactRetry=l}}function za(e){for(;e!=null;e=e.nextSibling){var a=e.nodeType;if(a===1||a===3)break;if(a===8){if(a=e.data,a==="$"||a==="$!"||a==="$?"||a==="$~"||a==="&"||a==="F!"||a==="F")break;if(a==="/$"||a==="/&")return null}}return e}var ls=null;function Um(e){e=e.nextSibling;for(var a=0;e;){if(e.nodeType===8){var t=e.data;if(t==="/$"||t==="/&"){if(a===0)return za(e.nextSibling);a--}else t!=="$"&&t!=="$!"&&t!=="$?"&&t!=="$~"&&t!=="&"||a++}e=e.nextSibling}return null}function Hm(e){e=e.previousSibling;for(var a=0;e;){if(e.nodeType===8){var t=e.data;if(t==="$"||t==="$!"||t==="$?"||t==="$~"||t==="&"){if(a===0)return e;a--}else t!=="/$"&&t!=="/&"||a++}e=e.previousSibling}return null}function Vv(e,a){function t(){l=!0}if(e.ownerDocument.activeElement===e)return!0;var l=!1;try{e.ownerDocument.addEventListener("focus",t,!0),(e.focus||HTMLElement.prototype.focus).call(e,a)}finally{e.ownerDocument.removeEventListener("focus",t,!0)}return l}function Xv(e){Rm(function(){Rm(function(a){return e(a)})})}function Hx(e,a,t){switch(a=cn(t),e){case"html":if(e=a.documentElement,!e)throw Error(y(452));return e;case"head":if(e=a.head,!e)throw Error(y(453));return e;case"body":if(e=a.body,!e)throw Error(y(454));return e;default:throw Error(y(451))}}function Nx(e,a,t){for(var l in t){var u=t[l];t.hasOwnProperty(l)&&u!=null&&te(e,a,l,null,yv,u)}t.dangerouslySetInnerHTML!=null&&(e.textContent=""),e.onclick===ot&&(e.onclick=null),wr(e)}function Qi(e){for(var a=e.attributes;a.length;)e.removeAttributeNode(a[0]);wr(e)}var qa=new Map,Nm=new Set;function pn(e){if(typeof e.getRootNode=="function"){var a=e.getRootNode();if(a.nodeType===9||a.nodeType===11)return a}return e.nodeType===9?e:e.ownerDocument}var Et=J.d;J.d={f:Yv,r:jv,D:Zv,C:Qv,L:Kv,m:Jv,X:$v,S:Wv,M:ey};function Yv(){var e=Et.f(),a=Nr();return e||a}function jv(e){var a=ro(e);a!==null&&a.tag===5&&a.type==="form"?bh(a):Et.r(e)}var po=typeof document>"u"?null:document;function _x(e,a,t){var l=po;if(l&&typeof a=="string"&&a){var u=Ra(a);u='link[rel="'+e+'"][href="'+u+'"]',typeof t=="string"&&(u+='[crossorigin="'+t+'"]'),Nm.has(u)||(Nm.add(u),e={rel:e,crossOrigin:t,href:a},l.querySelector(u)===null&&(a=l.createElement("link"),Ve(a,"link",e),qe(a),l.head.appendChild(a)))}}function Zv(e){Et.D(e),_x("dns-prefetch",e,null)}function Qv(e,a){Et.C(e,a),_x("preconnect",e,a)}function Kv(e,a,t){Et.L(e,a,t);var l=po;if(l&&e&&a){var u='link[rel="preload"][as="'+Ra(a)+'"]';a==="image"&&t&&t.imageSrcSet?(u+='[imagesrcset="'+Ra(t.imageSrcSet)+'"]',typeof t.imageSizes=="string"&&(u+='[imagesizes="'+Ra(t.imageSizes)+'"]')):u+='[href="'+Ra(e)+'"]';var o=u;switch(a){case"style":o=lo(e);break;case"script":o=mo(e)}if(!(qa.has(o)||(e=fe({rel:"preload",href:a==="image"&&t&&t.imageSrcSet?void 0:e,as:a},t),qa.set(o,e),l.querySelector(u)!==null||a==="style"&&l.querySelector(Tn(o))||a==="script"&&l.querySelector(kn(o))))){var n=l.createElement("link");Ve(n,"link",e),a==="style"&&(n[$f]=!0,n.onload=n.onerror=function(){gg(n)}),qe(n),l.head.appendChild(n)}}}function Jv(e,a){Et.m(e,a);var t=po;if(t&&e){var l=a&&typeof a.as=="string"?a.as:"script",u='link[rel="modulepreload"][as="'+Ra(l)+'"][href="'+Ra(e)+'"]',o=u;switch(l){case"audioworklet":case"paintworklet":case"serviceworker":case"sharedworker":case"worker":case"script":o=mo(e)}if(!qa.has(o)&&(e=fe({rel:"modulepreload",href:e},a),qa.set(o,e),t.querySelector(u)===null)){switch(l){case"audioworklet":case"paintworklet":case"serviceworker":case"sharedworker":case"worker":case"script":if(t.querySelector(kn(o)))return}l=t.createElement("link"),Ve(l,"link",e),qe(l),t.head.appendChild(l)}}}function Wv(e,a,t){Et.S(e,a,t);var l=po;if(l&&e){var u=Hu(l).hoistableStyles,o=lo(e);a=a||"default";var n=u.get(o);if(!n){var f={loading:0,preload:null};if(n=l.querySelector(Tn(o)))f.loading=5;else{e=fe({rel:"stylesheet",href:e,"data-precedence":a},t),(t=qa.get(o))&&ac(e,t);var r=n=l.createElement("link");qe(r),Ve(r,"link",e),r._p=new Promise(function(i,p){r.onload=i,r.onerror=p}),r.addEventListener("load",function(){f.loading|=1}),r.addEventListener("error",function(){f.loading|=2}),f.loading|=4,Vf(n,a,l)}n={type:"stylesheet",instance:n,count:1,state:f},u.set(o,n)}}}function $v(e,a){Et.X(e,a);var t=po;if(t&&e){var l=Hu(t).hoistableScripts,u=mo(e),o=l.get(u);o||(o=t.querySelector(kn(u)),o||(e=fe({src:e,async:!0},a),(a=qa.get(u))&&tc(e,a),o=t.createElement("script"),qe(o),Ve(o,"link",e),t.head.appendChild(o)),o={type:"script",instance:o,count:1,state:null},l.set(u,o))}}function ey(e,a){Et.M(e,a);var t=po;if(t&&e){var l=Hu(t).hoistableScripts,u=mo(e),o=l.get(u);o||(o=t.querySelector(kn(u)),o||(e=fe({src:e,async:!0,type:"module"},a),(a=qa.get(u))&&tc(e,a),o=t.createElement("script"),qe(o),Ve(o,"link",e),t.head.appendChild(o)),o={type:"script",instance:o,count:1,state:null},l.set(u,o))}}function _m(e,a,t,l){var u=(u=tl.current)?pn(u):null;if(!u)throw Error(y(446));switch(e){case"meta":case"title":return null;case"style":return typeof t.precedence=="string"&&typeof t.href=="string"?(t=lo(t.href),a=Hu(u).hoistableStyles,l=a.get(t),l||(l={type:"style",instance:null,count:0,state:null},a.set(t,l)),l):{type:"void",instance:null,count:0,state:null};case"link":if(t.rel==="stylesheet"&&typeof t.href=="string"&&typeof t.precedence=="string"){e=lo(t.href);var o=Hu(u).hoistableStyles,n=o.get(e);if(n||(u=u.ownerDocument||u,n={type:"stylesheet",instance:null,count:0,state:{loading:0,preload:null}},o.set(e,n),(o=u.querySelector(Tn(e)))?o._p||(n.instance=o,n.state.loading=5):(o=qa.get(e),o||(o={rel:"preload",as:"style",href:t.href,crossOrigin:t.crossOrigin,integrity:t.integrity,media:t.media,hrefLang:t.hrefLang,referrerPolicy:t.referrerPolicy},qa.set(e,o)),ay(u,e,o,n.state))),a&&l===null)throw Error(y(528,""));return n}if(a&&l!==null)throw Error(y(529,""));return null;case"script":return a=t.async,t=t.src,typeof t=="string"&&a&&typeof a!="function"&&typeof a!="symbol"?(t=mo(t),a=Hu(u).hoistableScripts,l=a.get(t),l||(l={type:"script",instance:null,count:0,state:null},a.set(t,l)),l):{type:"void",instance:null,count:0,state:null};default:throw Error(y(444,e))}}function lo(e){return'href="'+Ra(e)+'"'}function Tn(e){return'link[rel="stylesheet"]['+e+"]"}function Fx(e){return fe({},e,{"data-precedence":e.precedence,precedence:null})}function ay(e,a,t,l){if(a=e.querySelector('link[rel="preload"][as="style"]['+a+"]")){if(a[$f]!==!0){l.loading=1;return}}else a=e.createElement("link"),a[$f]=!0,a.onload=a.onerror=gg.bind(null,a),Ve(a,"link",t),qe(a),e.head.appendChild(a);l.preload=a,a.addEventListener("load",function(){return l.loading|=1}),a.addEventListener("error",function(){return l.loading|=2})}function mo(e){return'[src="'+Ra(e)+'"]'}function kn(e){return"script[async]"+e}function Fm(e,a,t){if(a.count++,a.instance===null)switch(a.type){case"style":var l=e.querySelector('style[data-href~="'+Ra(t.href)+'"]');if(l)return a.instance=l,qe(l),l;var u=fe({},t,{"data-href":t.href,"data-precedence":t.precedence,href:null,precedence:null});return l=(e.ownerDocument||e).createElement("style"),qe(l),Ve(l,"style",u),Vf(l,t.precedence,e),a.instance=l;case"stylesheet":u=lo(t.href);var o=e.querySelector(Tn(u));if(o)return a.state.loading|=4,a.instance=o,qe(o),o;l=Fx(t),(u=qa.get(u))&&ac(l,u),o=(e.ownerDocument||e).createElement("link"),qe(o);var n=o;return n._p=new Promise(function(f,r){n.onload=f,n.onerror=r}),Ve(o,"link",l),a.state.loading|=4,Vf(o,t.precedence,e),a.instance=o;case"script":return o=mo(t.src),(u=e.querySelector(kn(o)))?(a.instance=u,qe(u),u):(l=t,(u=qa.get(o))&&(l=fe({},t),tc(l,u)),e=e.ownerDocument||e,u=e.createElement("script"),qe(u),Ve(u,"link",l),e.head.appendChild(u),a.instance=u);case"void":return null;default:throw Error(y(443,a.type))}else a.type==="stylesheet"&&(a.state.loading&4)===0&&(l=a.instance,a.state.loading|=4,Vf(l,t.precedence,e));return a.instance}function Vf(e,a,t){for(var l=t.querySelectorAll('link[rel="stylesheet"][data-precedence],style[data-precedence]'),u=l.length?l[l.length-1]:null,o=u,n=0;n<l.length;n++){var f=l[n];if(f.dataset.precedence===a)o=f;else if(o!==u)break}o?o.parentNode.insertBefore(e,o.nextSibling):(a=t.nodeType===9?t.head:t,a.insertBefore(e,a.firstChild))}function ac(e,a){e.crossOrigin==null&&(e.crossOrigin=a.crossOrigin),e.referrerPolicy==null&&(e.referrerPolicy=a.referrerPolicy),e.title==null&&(e.title=a.title)}function tc(e,a){e.crossOrigin==null&&(e.crossOrigin=a.crossOrigin),e.referrerPolicy==null&&(e.referrerPolicy=a.referrerPolicy),e.integrity==null&&(e.integrity=a.integrity)}var Xf=null;function Gm(e,a,t){if(Xf===null){var l=new Map,u=Xf=new Map;u.set(t,l)}else u=Xf,l=u.get(t),l||(l=new Map,u.set(t,l));if(l.has(e))return l;for(l.set(e,null),t=t.getElementsByTagName(e),u=0;u<t.length;u++){var o=t[u];if(!(o[Cn]||o[_e]||e==="link"&&o.getAttribute("rel")==="stylesheet")&&o.namespaceURI!=="http://www.w3.org/2000/svg"){var n=o.getAttribute(a)||"";n=e+n;var f=l.get(n);f?f.push(o):l.set(n,[o])}}return l}function us(e,a,t){e=e.ownerDocument||e,e.head.insertBefore(t,a==="title"?e.querySelector("head > title"):null)}function ty(e,a,t){if(t===1||a.itemProp!=null)return!1;switch(e){case"meta":case"title":return!0;case"style":if(typeof a.precedence!="string"||typeof a.href!="string"||a.href==="")break;return!0;case"link":if(typeof a.rel!="string"||typeof a.href!="string"||a.href===""||a.onLoad||a.onError)break;return a.rel==="stylesheet"?(e=a.disabled,typeof a.precedence=="string"&&e==null):!0;case"script":if(a.async&&typeof a.async!="function"&&typeof a.async!="symbol"&&!a.onLoad&&!a.onError&&a.src&&typeof a.src=="string")return!0}return!1}function Pm(e,a){return e==="img"&&a.src!=null&&a.src!==""&&a.onLoad==null&&a.loading!=="lazy"}function Gx(e){return!(e.type==="stylesheet"&&(e.state.loading&3)===0)}function Px(e){return(e.width||100)*(e.height||100)*(typeof devicePixelRatio=="number"?devicePixelRatio:1)*.25}function Vm(e,a){typeof a.decode=="function"&&(e.imgCount++,a.complete||(e.imgBytes+=Px(a),e.suspenseyImages.push(a)),e=oy.bind(e),a.decode().then(e,e))}function ly(e,a,t,l){if(t.type==="stylesheet"&&(typeof l.media!="string"||matchMedia(l.media).matches!==!1)&&(t.state.loading&4)===0){if(t.instance===null){var u=lo(l.href),o=a.querySelector(Tn(u));if(o){a=o._p,a!==null&&typeof a=="object"&&typeof a.then=="function"&&(e.count++,e=mn.bind(e),a.then(e,e)),t.state.loading|=4,t.instance=o,qe(o);return}o=a.ownerDocument||a,l=Fx(l),(u=qa.get(u))&&ac(l,u),o=o.createElement("link"),qe(o);var n=o;n._p=new Promise(function(f,r){n.onload=f,n.onerror=r}),Ve(o,"link",l),t.instance=o}e.stylesheets===null&&(e.stylesheets=new Map),e.stylesheets.set(t,a),(a=t.state.preload)&&(t.state.loading&3)===0&&(e.count++,t=mn.bind(e),a.addEventListener("load",t),a.addEventListener("error",t))}}var Yf=0;function uy(e,a){return e.stylesheets&&e.count===0&&jf(e,e.stylesheets),0<e.count||0<e.imgCount?function(t){var l=setTimeout(function(){if(e.stylesheets&&jf(e,e.stylesheets),e.unsuspend){var o=e.unsuspend;e.unsuspend=null,o()}},6e4+a);0<e.imgBytes&&Yf===0&&(Yf=62500*Sv());var u=setTimeout(function(){if(e.waitingForImages=!1,e.count===0&&(e.stylesheets&&jf(e,e.stylesheets),e.unsuspend)){var o=e.unsuspend;e.unsuspend=null,o()}},(e.imgBytes>Yf?50:800)+a);return e.unsuspend=t,function(){e.unsuspend=null,clearTimeout(l),clearTimeout(u)}}:null}function Vx(e){if(e.count===0&&(e.imgCount===0||!e.waitingForImages)){if(e.stylesheets)jf(e,e.stylesheets);else if(e.unsuspend){var a=e.unsuspend;e.unsuspend=null,a()}}}function mn(){this.count--,Vx(this)}function oy(){this.imgCount--,Vx(this)}var Sr=null;function jf(e,a){e.stylesheets=null,e.unsuspend!==null&&(e.count++,Sr=new Map,a.forEach(ny,e),Sr=null,mn.call(e))}function ny(e,a){if(!(a.state.loading&4)){var t=Sr.get(e);if(t)var l=t.get(null);else{t=new Map,Sr.set(e,t);for(var u=e.querySelectorAll("link[data-precedence],style[data-precedence]"),o=0;o<u.length;o++){var n=u[o];(n.nodeName==="LINK"||n.getAttribute("media")!=="not all")&&(t.set(n.dataset.precedence,n),l=n)}l&&t.set(null,l)}u=a.instance,n=u.getAttribute("data-precedence"),o=t.get(n)||l,o===l&&t.set(null,u),t.set(n,u),this.count++,l=mn.bind(this),u.addEventListener("load",l),u.addEventListener("error",l),o?o.parentNode.insertBefore(u,o.nextSibling):(e=e.nodeType===9?e.head:e,e.insertBefore(u,e.firstChild)),a.state.loading|=4}}var uo={$$typeof:ut,Provider:null,Consumer:null,_currentValue:Nl,_currentValue2:Nl,_threadCount:0};function fy(e,a,t,l,u,o,n,f,r){this.tag=1,this.containerInfo=e,this.pingCache=this.current=this.pendingChildren=null,this.timeoutHandle=-1,this.callbackNode=this.next=this.pendingContext=this.context=this.cancelPendingCommit=null,this.callbackPriority=0,this.expirationTimes=bi(-1),this.entangledLanes=this.shellSuspendCounter=this.errorRecoveryDisabledLanes=this.expiredLanes=this.warmLanes=this.pingedLanes=this.suspendedLanes=this.pendingLanes=0,this.entanglements=bi(0),this.hiddenUpdates=bi(null),this.identifierPrefix=l,this.onUncaughtError=u,this.onCaughtError=o,this.onRecoverableError=n,this.pooledCache=null,this.pooledCacheLanes=0,this.formState=r,this.transitionTypes=null,this.incompleteTransitions=new Map}function Xx(e,a,t,l,u,o,n,f,r,i,p,h){return e=new fy(e,a,t,n,r,i,p,h,f),a=1,o===!0&&(a|=24),o=ra(3,null,null,a),e.current=o,o.stateNode=e,a=Ss(),a.refCount++,e.pooledCache=a,a.refCount++,o.memoizedState={element:l,isDehydrated:t,cache:a},ws(o),e}function Yx(e){return e?(e=Eu,e):Eu}function jx(e,a,t,l,u,o){u=Yx(u),l.context===null?l.context=u:l.pendingContext=u,l=ul(a),l.payload={element:t},o=o===void 0?null:o,o!==null&&(l.callback=o),t=ol(e,l,a),t!==null&&(ia(t,e,a),Xo(t,e,a))}function Xm(e,a){if(e=e.memoizedState,e!==null&&e.dehydrated!==null){var t=e.retryLane;e.retryLane=t!==0&&t<a?t:a}}function lc(e,a){Xm(e,a),(e=e.alternate)&&Xm(e,a)}function Zx(e){if(e.tag===13||e.tag===31){var a=au(e,67108864);a!==null&&ia(a,e,67108864),lc(e,67108864)}}function Ym(e){if(e.tag===13||e.tag===31){var a=Sa();a=ds(a);var t=au(e,a);t!==null&&ia(t,e,a),lc(e,a)}}var oo=!0;function ry(e,a,t,l){var u=z.T;z.T=null;var o=J.p;try{J.p=2,uc(e,a,t,l)}finally{J.p=o,z.T=u}}function iy(e,a,t,l){var u=z.T;z.T=null;var o=J.p;try{J.p=8,uc(e,a,t,l)}finally{J.p=o,z.T=u}}function uc(e,a,t,l){if(oo){var u=os(l);if(u===null)Yi(e,a,l,br,t),jm(e,l);else if(sy(u,e,a,t,l))l.stopPropagation();else if(jm(e,l),a&4&&-1<dy.indexOf(e)){for(;u!==null;){var o=ro(u);if(o!==null)switch(o.tag){case 3:if(o=o.stateNode,o.current.memoizedState.isDehydrated){var n=El(o.pendingLanes);if(n!==0){var f=o;for(f.pendingLanes|=2,f.entangledLanes|=2;n;){var r=1<<31-Ca(n);f.entanglements[1]|=r,n&=~r}ct(o),(K&6)===0&&(xr=va()+500,An(0,!1))}}break;case 31:case 13:f=au(o,2),f!==null&&ia(f,o,2),Nr(),lc(o,2)}if(o=os(l),o===null&&Yi(e,a,l,br,t),o===u)break;u=o}u!==null&&l.stopPropagation()}else Yi(e,a,l,null,t)}}function os(e){return e=ps(e),oc(e)}var br=null;function oc(e){if(br=null,e=Ul(e),e!==null){var a=xn(e);if(a===null)e=null;else{var t=a.tag;if(t===13){if(e=$m(a),e!==null)return e;e=null}else if(t===31){if(e=eg(a),e!==null)return e;e=null}else if(t===3){if(a.stateNode.current.memoizedState.isDehydrated)return a.tag===3?a.stateNode.containerInfo:null;e=null}else a!==e&&(e=null)}}return br=e,null}function Qx(e){switch(e){case"beforetoggle":case"cancel":case"click":case"close":case"contextmenu":case"copy":case"cut":case"auxclick":case"dblclick":case"dragend":case"dragstart":case"drop":case"focusin":case"focusout":case"input":case"invalid":case"keydown":case"keypress":case"keyup":case"mousedown":case"mouseup":case"paste":case"pause":case"play":case"pointercancel":case"pointerdown":case"pointerup":case"ratechange":case"reset":case"seeked":case"submit":case"toggle":case"touchcancel":case"touchend":case"touchstart":case"volumechange":case"change":case"selectionchange":case"textInput":case"compositionstart":case"compositionend":case"compositionupdate":case"beforeblur":case"afterblur":case"beforeinput":case"blur":case"fullscreenchange":case"fullscreenerror":case"focus":case"hashchange":case"popstate":case"select":case"selectstart":return 2;case"drag":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"mousemove":case"mouseout":case"mouseover":case"pointermove":case"pointerout":case"pointerover":case"resize":case"scroll":case"touchmove":case"wheel":case"mouseenter":case"mouseleave":case"pointerenter":case"pointerleave":return 8;case"message":switch(I0()){case ng:return 2;case fg:return 8;case Wf:case w0:return 32;case rg:return 268435456;default:return 32}default:return 32}}var ns=!1,il=null,dl=null,sl=null,gn=new Map,hn=new Map,Qt=[],dy="mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");function jm(e,a){switch(e){case"focusin":case"focusout":il=null;break;case"dragenter":case"dragleave":dl=null;break;case"mouseover":case"mouseout":sl=null;break;case"pointerover":case"pointerout":gn.delete(a.pointerId);break;case"gotpointercapture":case"lostpointercapture":hn.delete(a.pointerId)}}function Eo(e,a,t,l,u,o){return e===null||e.nativeEvent!==o?(e={blockedOn:a,domEventName:t,eventSystemFlags:l,nativeEvent:o,targetContainers:[u]},a!==null&&(a=ro(a),a!==null&&Zx(a)),e):(e.eventSystemFlags|=l,a=e.targetContainers,u!==null&&a.indexOf(u)===-1&&a.push(u),e)}function sy(e,a,t,l,u){switch(a){case"focusin":return il=Eo(il,e,a,t,l,u),!0;case"dragenter":return dl=Eo(dl,e,a,t,l,u),!0;case"mouseover":return sl=Eo(sl,e,a,t,l,u),!0;case"pointerover":var o=u.pointerId;return gn.set(o,Eo(gn.get(o)||null,e,a,t,l,u)),!0;case"gotpointercapture":return o=u.pointerId,hn.set(o,Eo(hn.get(o)||null,e,a,t,l,u)),!0}return!1}function Kx(e){var a=Ul(e.target);if(a!==null){var t=xn(a);if(t!==null){if(a=t.tag,a===13){if(a=$m(t),a!==null){e.blockedOn=a,vp(e.priority,function(){Ym(t)});return}}else if(a===31){if(a=eg(t),a!==null){e.blockedOn=a,vp(e.priority,function(){Ym(t)});return}}else if(a===3&&t.stateNode.current.memoizedState.isDehydrated){e.blockedOn=t.tag===3?t.stateNode.containerInfo:null;return}}}e.blockedOn=null}function Zf(e){if(e.blockedOn!==null)return!1;for(var a=e.targetContainers;0<a.length;){var t=os(e.nativeEvent);if(t===null){t=e.nativeEvent;var l=new t.constructor(t.type,t);id=l,t.target.dispatchEvent(l),id=null}else return a=ro(t),a!==null&&Zx(a),e.blockedOn=t,!1;a.shift()}return!0}function Zm(e,a,t){Zf(e)&&t.delete(a)}function cy(){ns=!1,il!==null&&Zf(il)&&(il=null),dl!==null&&Zf(dl)&&(dl=null),sl!==null&&Zf(sl)&&(sl=null),gn.forEach(Zm),hn.forEach(Zm)}function kf(e,a){e.blockedOn===a&&(e.blockedOn=null,ns||(ns=!0,De.unstable_scheduleCallback(De.unstable_NormalPriority,cy)))}var Mf=null;function Qm(e){Mf!==e&&(Mf=e,De.unstable_scheduleCallback(De.unstable_NormalPriority,function(){Mf===e&&(Mf=null);for(var a=0;a<e.length;a+=3){var t=e[a],l=e[a+1],u=e[a+2];if(typeof l!="function"){if(oc(l||t)===null)continue;break}var o=ro(t);o!==null&&(e.splice(a,3),a-=3,wd(o,{pending:!0,data:u,method:t.method,action:l},l,u))}}))}function no(e){function a(r){return kf(r,e)}il!==null&&kf(il,e),dl!==null&&kf(dl,e),sl!==null&&kf(sl,e),gn.forEach(a),hn.forEach(a);for(var t=0;t<Qt.length;t++){var l=Qt[t];l.blockedOn===e&&(l.blockedOn=null)}for(;0<Qt.length&&(t=Qt[0],t.blockedOn===null);)Kx(t),t.blockedOn===null&&Qt.shift();if(t=(e.ownerDocument||e).$$reactFormReplay,t!=null)for(l=0;l<t.length;l+=3){var u=t[l],o=t[l+1],n=u[sa]||null;if(typeof o=="function")n||Qm(t);else if(n){var f=null;if(o&&o.hasAttribute("formAction")){if(u=o,n=o[sa]||null)f=n.formAction;else if(oc(u)!==null)continue}else f=n.action;typeof f=="function"?t[l+1]=f:(t.splice(l,3),l-=3),Qm(t)}}}function Jx(){function e(o){o.canIntercept&&o.info==="react-transition"&&o.intercept({handler:function(){return new Promise(function(n){return u=n})},focusReset:"manual",scroll:"manual"})}function a(){u!==null&&(u(),u=null),l||setTimeout(t,20)}function t(){if(!l&&!navigation.transition){var o=navigation.currentEntry;o&&o.url!=null&&navigation.navigate(o.url,{state:o.getState(),info:"react-transition",history:"replace"})}}if(typeof navigation=="object"){var l=!1,u=null;return navigation.addEventListener("navigate",e),navigation.addEventListener("navigatesuccess",a),navigation.addEventListener("navigateerror",a),setTimeout(t,100),function(){l=!0,navigation.removeEventListener("navigate",e),navigation.removeEventListener("navigatesuccess",a),navigation.removeEventListener("navigateerror",a),u!==null&&(u(),u=null)}}}function nc(e){this._internalRoot=e}Gr.prototype.render=nc.prototype.render=function(e){var a=this._internalRoot;if(a===null)throw Error(y(409));var t=a.current,l=Sa();jx(t,l,e,a,null,null)};Gr.prototype.unmount=nc.prototype.unmount=function(){var e=this._internalRoot;if(e!==null){this._internalRoot=null;var a=e.containerInfo;jx(e.current,2,null,e,null,null),Nr(),a[fo]=null}};function Gr(e){this._internalRoot=e}Gr.prototype.unstable_scheduleHydration=function(e){if(e){var a=mg();e={blockedOn:null,target:e,priority:a};for(var t=0;t<Qt.length&&a!==0&&a<Qt[t].priority;t++);Qt.splice(t,0,e),t===0&&Kx(e)}};var Km=Jm.version;if(Km!=="19.3.1")throw Error(y(527,Km,"19.3.1"));J.findDOMNode=function(e){var a=e._reactInternals;if(a===void 0)throw typeof e.render=="function"?Error(y(188)):(e=Object.keys(e).join(","),Error(y(268,e)));return e=p0(a),e=e!==null?ag(e):null,e=e===null?null:e.stateNode,e};var py={bundleType:0,version:"19.3.1",rendererPackageName:"react-dom",currentDispatcherRef:z,reconcilerVersion:"19.3.1"};if(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__<"u"&&(zo=__REACT_DEVTOOLS_GLOBAL_HOOK__,!zo.isDisabled&&zo.supportsFiber))try{Ln=zo.inject(py),ya=zo}catch{}var zo;Pr.createRoot=function(e,a){if(!Wm(e))throw Error(y(299));var t=!1,l="",u=Bh,o=Rh,n=Oh;return a!=null&&(a.unstable_strictMode===!0&&(t=!0),a.identifierPrefix!==void 0&&(l=a.identifierPrefix),a.onUncaughtError!==void 0&&(u=a.onUncaughtError),a.onCaughtError!==void 0&&(o=a.onCaughtError),a.onRecoverableError!==void 0&&(n=a.onRecoverableError)),a=Xx(e,1,!1,null,null,t,l,null,u,o,n,Jx),e[fo]=a.current,Js(e),new nc(a)};Pr.hydrateRoot=function(e,a,t){if(!Wm(e))throw Error(y(299));var l=!1,u="",o=Bh,n=Rh,f=Oh,r=null;return t!=null&&(t.unstable_strictMode===!0&&(l=!0),t.identifierPrefix!==void 0&&(u=t.identifierPrefix),t.onUncaughtError!==void 0&&(o=t.onUncaughtError),t.onCaughtError!==void 0&&(n=t.onCaughtError),t.onRecoverableError!==void 0&&(f=t.onRecoverableError),t.formState!==void 0&&(r=t.formState)),a=Xx(e,1,!0,a,t??null,l,u,r,o,n,f,Jx),a.context=Yx(null),t=a.current,l=Sa(),l=ds(l),u=ul(l),u.callback=null,ol(t,u,l),t=l,a.current.lanes=t,yn(a,t),ct(a),e[fo]=a.current,Js(e),new Gr(a)};Pr.version="19.3.1"});var aL=Ja((dC,eL)=>{"use strict";function $x(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE($x)}catch(e){console.error(e)}}$x(),eL.exports=Wx()});var mL=Ja(Yr=>{"use strict";var jy=Symbol.for("react.transitional.element"),Zy=Symbol.for("react.fragment");function pL(e,a,t){var l=null;if(t!==void 0&&(l=""+t),a.key!==void 0&&(l=""+a.key),"key"in a){t={};for(var u in a)u!=="key"&&(t[u]=a[u])}else t=a;return a=t.ref,{$$typeof:jy,type:e,key:l,ref:a!==void 0?a:null,props:t}}Yr.Fragment=Zy;Yr.jsx=pL;Yr.jsxs=pL});var xe=Ja((vb,gL)=>{"use strict";gL.exports=mL()});var ue=Y(pa()),AL=Y(aL());var Xr=Y(pa());var Vr=(...e)=>e.filter((a,t,l)=>!!a&&a.trim()!==""&&l.indexOf(a)===t).join(" ").trim();var tL=e=>e.replace(/([a-z0-9])([A-Z])/g,"$1-$2").toLowerCase();var lL=e=>e.replace(/^([A-Z])|[\s-_]+(\w)/g,(a,t,l)=>l?l.toUpperCase():t.toLowerCase());var fc=e=>{let a=lL(e);return a.charAt(0).toUpperCase()+a.slice(1)};var Mn=Y(pa());var uL={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"};var oL=e=>{for(let a in e)if(a.startsWith("aria-")||a==="role"||a==="title")return!0;return!1};var nL=(0,Mn.forwardRef)(({color:e="currentColor",size:a=24,strokeWidth:t=2,absoluteStrokeWidth:l,className:u="",children:o,iconNode:n,...f},r)=>(0,Mn.createElement)("svg",{ref:r,...uL,width:a,height:a,stroke:e,strokeWidth:l?Number(t)*24/Number(a):t,className:Vr("lucide",u),...!o&&!oL(f)&&{"aria-hidden":"true"},...f},[...n.map(([i,p])=>(0,Mn.createElement)(i,p)),...Array.isArray(o)?o:[o]]));var M=(e,a)=>{let t=(0,Xr.forwardRef)(({className:l,...u},o)=>(0,Xr.createElement)(nL,{ref:o,iconNode:a,className:Vr(`lucide-${tL(fc(e))}`,`lucide-${e}`,l),...u}));return t.displayName=fc(e),t};var my=[["path",{d:"m12 19-7-7 7-7",key:"1l729n"}],["path",{d:"M19 12H5",key:"x3x0zl"}]],Dn=M("arrow-left",my);var gy=[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"m12 5 7 7-7 7",key:"xquz4c"}]],vl=M("arrow-right",gy);var hy=[["path",{d:"M2 10v3",key:"1fnikh"}],["path",{d:"M6 6v11",key:"11sgs0"}],["path",{d:"M10 3v18",key:"yhl04a"}],["path",{d:"M14 8v7",key:"3a1oy3"}],["path",{d:"M18 5v13",key:"123xd1"}],["path",{d:"M22 10v3",key:"154ddg"}]],lu=M("audio-lines",hy);var xy=[["path",{d:"M12 7v14",key:"1akyts"}],["path",{d:"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z",key:"ruj8y"}]],Ua=M("book-open",xy);var Ly=[["path",{d:"M20 6 9 17l-5-5",key:"1gmf2c"}]],Bn=M("check",Ly);var vy=[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]],uu=M("chevron-down",vy);var yy=[["path",{d:"m15 18-6-6 6-6",key:"1wnfg3"}]],go=M("chevron-left",yy);var Cy=[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]],yl=M("chevron-right",Cy);var Sy=[["path",{d:"m6 17 5-5-5-5",key:"xnjwq"}],["path",{d:"m13 17 5-5-5-5",key:"17xmmf"}]],Rn=M("chevrons-right",Sy);var by=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M8 12h8",key:"1wcyev"}],["path",{d:"M12 8v8",key:"napkw2"}]],Cl=M("circle-plus",by);var Iy=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["circle",{cx:"12",cy:"10",r:"3",key:"ilqhr7"}],["path",{d:"M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662",key:"154egf"}]],zt=M("circle-user",Iy);var wy=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 6v6h4",key:"135r8i"}]],On=M("clock-3",wy);var Ay=[["path",{d:"M12.67 19a2 2 0 0 0 1.416-.588l6.154-6.172a6 6 0 0 0-8.49-8.49L5.586 9.914A2 2 0 0 0 5 11.328V18a1 1 0 0 0 1 1z",key:"18jl4k"}],["path",{d:"M16 8 2 22",key:"vp34q"}],["path",{d:"M17.5 15H9",key:"1oz8nu"}]],ou=M("feather",Ay);var Ty=[["path",{d:"M2 7v10",key:"a2pl2d"}],["path",{d:"M6 5v14",key:"1kq3d7"}],["rect",{width:"12",height:"18",x:"10",y:"3",rx:"2",key:"13i7bc"}]],En=M("gallery-horizontal-end",Ty);var ky=[["path",{d:"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5",key:"mvr1a0"}]],zn=M("heart",ky);var My=[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",key:"5wwlr5"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"r6nss1"}]],Sl=M("house",My);var Dy=[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2",key:"1w4ew1"}],["path",{d:"M7 11V7a5 5 0 0 1 9.9-1",key:"1mm8w8"}]],bl=M("lock-open",Dy);var By=[["path",{d:"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",key:"10ikf1"}]],Za=M("play",By);var Ry=[["path",{d:"M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z",key:"rib7q0"}],["path",{d:"M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z",key:"1ymkrd"}]],qn=M("quote",Ry);var Oy=[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}]],Un=M("rotate-ccw",Oy);var Ey=[["path",{d:"M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8",key:"1p45f6"}],["path",{d:"M21 3v5h-5",key:"1q7to0"}]],Hn=M("rotate-cw",Ey);var zy=[["path",{d:"m21 21-4.34-4.34",key:"14j7rj"}],["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}]],Nn=M("search",zy);var qy=[["path",{d:"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",key:"1ffxy3"}],["path",{d:"m21.854 2.147-10.94 10.939",key:"12cjpa"}]],_n=M("send",qy);var Uy=[["path",{d:"M14 17H5",key:"gfn3mx"}],["path",{d:"M19 7h-9",key:"6i9tg"}],["circle",{cx:"17",cy:"17",r:"3",key:"18b49y"}],["circle",{cx:"7",cy:"7",r:"3",key:"dfmy0x"}]],Fn=M("settings-2",Uy);var Hy=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M8 14s1.5 2 4 2 4-2 4-2",key:"1y1vjs"}],["line",{x1:"9",x2:"9.01",y1:"9",y2:"9",key:"yxxnd0"}],["line",{x1:"15",x2:"15.01",y1:"9",y2:"9",key:"1p4y9e"}]],ho=M("smile",Hy);var Ny=[["path",{d:"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",key:"1s2grr"}],["path",{d:"M20 2v4",key:"1rf3ol"}],["path",{d:"M22 4h-4",key:"gwowj6"}],["circle",{cx:"4",cy:"20",r:"2",key:"6kqj1y"}]],qt=M("sparkles",Ny);var _y=[["path",{d:"M10 14.66v1.626a2 2 0 0 1-.976 1.696A5 5 0 0 0 7 21.978",key:"1n3hpd"}],["path",{d:"M14 14.66v1.626a2 2 0 0 0 .976 1.696A5 5 0 0 1 17 21.978",key:"rfe1zi"}],["path",{d:"M18 9h1.5a1 1 0 0 0 0-5H18",key:"7xy6bh"}],["path",{d:"M4 22h16",key:"57wxv0"}],["path",{d:"M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z",key:"1mhfuq"}],["path",{d:"M6 9H4.5a1 1 0 0 1 0-5H6",key:"tex48p"}]],Gn=M("trophy",_y);var Fy=[["circle",{cx:"12",cy:"8",r:"5",key:"1hypcn"}],["path",{d:"M20 21a8 8 0 0 0-16 0",key:"rfgkzh"}]],Il=M("user-round",Fy);var Gy=[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["path",{d:"M16 3.128a4 4 0 0 1 0 7.744",key:"16gr8j"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}]],xo=M("users",Gy);var Py=[["path",{d:"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",key:"uqj9uw"}],["path",{d:"M16 9a5 5 0 0 1 0 6",key:"1q6k2b"}],["path",{d:"M19.364 18.364a9 9 0 0 0 0-12.728",key:"ijwkga"}]],Lo=M("volume-2",Py);var Vy=[["path",{d:"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",key:"uqj9uw"}],["line",{x1:"22",x2:"16",y1:"9",y2:"15",key:"1ewh16"}],["line",{x1:"16",x2:"22",y1:"9",y2:"15",key:"5ykzw1"}]],vo=M("volume-x",Vy);var Xy=[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]],nu=M("x",Xy);function rc(e){let a=new Map;for(let l of e){let u=l.work_id?.trim();if(!u)continue;let o=a.get(u)??[];l.work_lead?o.unshift(l):o.push(l),a.set(u,o)}let t=[];for(let[l,u]of a){let o=u[0].work_title?.trim();o&&t.push({id:l,title:o,cast:u,summary:u[0].work_summary??"",poster:ua(u[0].work_poster_path),count:u.reduce((n,f)=>n+f.openings.length,0)})}return t}function fL(e,a,t){if(!t.trim()||Array.from(t.trim()).length>24||/[\p{Cc}\p{Cf}]/u.test(t))throw Error("\u8BF7\u586B\u5199 1 \u5230 24 \u5B57\u7684\u79F0\u547C");if(!e.openings.some(l=>l.id===a.id))throw Error("\u8BF7\u91CD\u65B0\u9009\u62E9\u5F00\u573A");return{character_id:e.id,release_id:e.release_id,opening_id:a.id,player_name:t.trim()}}function ua(e){return e&&window.readerBridge.assets.has(e)?e:e&&/^\/story\/work-media\/[\w-]+\/(work_poster|character_banner)\/[a-f0-9]{64}$/.test(e)||e&&/^\/story\/(portrait|opening-image|scene-video|opening-video)\/[\w-]+\/[\w-]+(?:\/[\w-]+)?$/.test(e)?"/v1"+e:void 0}function yo(e,a){return e.release_id?ua(a.image_path)||ua("/story/opening-image/"+e.id+"/"+e.release_id+"/"+a.id):ua(a.image_path)}function rL(e,a,t=e.history){let l=e.story_media,u=t?.find(p=>p.sequence===0)?.turn,o=e.character,n=e.selected??o?.openings.find(p=>p.id===u?.opening_id),f=u?.scene?.[0]||n?.title||l?.opening_image?.location,r=a.scene?.[0]||t?.reduce((p,h)=>h.turn.scene?.[0]||p,"")||f,i=l?.opening_image&&r&&l.opening_image.location===r?ua(l.opening_image.path):void 0;return{place:r,image:i||(o&&n&&r===f?yo(o,n):void 0),fallbackImage:ua(l?.opening_image?.path)||(o&&n?yo(o,n):void 0),portrait:ua(o?.portrait_path),idle:r?ua(l?.scene_videos?.[r]):void 0,intro:ua(l?.opening_video?.path)}}async function Pn(e,a,t){let l=await window.studioPost(e,a,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(a),signal:t,cache:"no-store"});if(l.status===401||l.status===403)throw Error("\u8BF7\u5148\u767B\u5F55\u5DF2\u6CE8\u518C\u7684 aita \u8D26\u53F7");if(l.status===404)throw Error("\u6545\u4E8B\u4E0D\u53EF\u7528");if(l.status===409)throw Error("\u5267\u60C5\u7248\u672C\u6216\u72B6\u6001\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00");if(!l.ok||l.headers.get("content-type")?.includes("text/html"))throw Error("\u6682\u65F6\u65E0\u6CD5\u8FDE\u63A5\u5267\u60C5\u670D\u52A1\uFF0C\u8BF7\u91CD\u8BD5");return l}async function Ut(e,a,t){return(await Pn(e,a,t)).json()}async function*iL(e){let a=e.getReader(),t=new TextDecoder,l="";try{for(;;){let{done:u,value:o}=await a.read();l+=t.decode(o,{stream:!u});let n=l.split(`
`);l=u?"":n.pop();for(let f of n)if(f.trim()){let r=JSON.parse(f);if(r.type==="error")throw Error(r.error||"\u56DE\u590D\u4E2D\u65AD");yield r}if(u)return}}finally{await a.cancel().catch(()=>{})}}async function*dL(e,a){let t=!1;for await(let l of iL(e))if(typeof l.type=="string"&&l.type.startsWith("voice.")&&a?.(l),!t&&(l.type==="preview"&&(yield{preview:l.blocks,retry:l.retry}),l.type==="final"&&l.turn?.blocks?.length&&(t=!0,yield{session:l.session,unlocks:l.achievement_unlocks,entry:{turn:l.turn,sequence:l.sequence}},!a)))return;if(!t)throw Error("\u56DE\u590D\u4E2D\u65AD\uFF0C\u8BF7\u5148\u56DE\u5230\u6545\u4E8B\u786E\u8BA4\u8FDB\u5EA6")}async function*sL(e){let a=0;for await(let t of iL(e)){if(t.type==="done"&&a===4)return;if(t.type!=="suggestion"||t.index!==a||a>=4||typeof t.text!="string"||!t.text.trim()||t.text.length>220)break;a++,yield{text:t.text.trim(),label:typeof t.label=="string"?t.label:""}}throw Error("\u5EFA\u8BAE\u672A\u751F\u6210\u5B8C\u6574\uFF0C\u8BF7\u91CD\u8BD5")}function fu(e){let a=[];for(let[t,l]of e.entries()){let u=a.at(-1),o=l.text.trim(),n=/^(?:（[\s\S]+）|\([\s\S]+\))$/.test(o),r=l.kind==="reaction"||l.kind==="action"||!l.speaker&&n;if(u&&!u.speaker&&!u.direction&&!l.speaker&&!r){u.text=[u.text.trimEnd(),o].filter(Boolean).join(`
`);continue}u?.speaker&&!u.direction&&(!l.speaker||l.speaker===u.speaker)&&(r||!l.speaker&&(!l.kind||l.kind==="narration")&&(o.startsWith(u.speaker)||/^[她他](?!们)/.test(o)))?o&&(u.action+=(u.action?`
`:"")+(n?o:"\uFF08"+o+"\uFF09")):a.push({...l,raw:t,action:"",direction:r})}return a}var Yy=["aita-h5-preview.macsetsun.workers.dev","127.0.0.1","localhost"].includes(location.hostname);function ru(){return Yy?window.Telegram?.WebApp:void 0}function ic(){let e=ru();return!!(e?.initData&&!e.isFullscreen&&e.isVersionAtLeast?.("8.0")&&e.requestFullscreen)}function cL(){let e=ru();if(!(!e||!ic()))try{e.requestFullscreen?.()}catch{e.expand()}}var Qy=Y(pa()),hL=Y(xe());var xL=`/* Shared by the full app and the standalone story reader. */
:root {
  --aita-ink: #343139;
  --aita-paper: #F8F6F2;
  --aita-coral: #E77E76;
  --aita-on-coral: #281E23;
  --aita-coral-soft: #F0A39C;
  --aita-ink-glass: rgb(52 49 57 / 65%);
  --aita-paper-muted: rgb(248 246 242 / 65%);
  --aita-coral-surface: color-mix(in srgb, var(--aita-coral) 15%, var(--aita-ink));
  --aita-coral-text: color-mix(in srgb, var(--aita-coral) 80%, var(--aita-paper));
}


:root {
  color-scheme: dark;
  --title: 15px;
  --body: 15px;
  --meta: 13px;
  --action: 14px;
  --chip: 11px;
  --input: 15px;
  font:
    500 var(--body)/1.33 'PingFang SC',
    'Noto Sans SC Variable',
    -apple-system,
    BlinkMacSystemFont,
    'Microsoft YaHei',
    system-ui,
    sans-serif;
  color: #f3f6fc;
  background: #10131a;
}
* {
  box-sizing: border-box;
}
body,
h2,
h3,
p {
  margin: 0;
}
body {
  overflow: hidden;
}
button,
input {
  border: 0;
  color: inherit;
  font: inherit;
  background: transparent;
  padding: 0;
  cursor: pointer;
}
button,
span,
h2,
h3 {
  display: flex;
  align-items: center;
  gap: 6px;
}
button {
  justify-content: center;
}
button:disabled {
  opacity: 0.42;
}
button:active {
  opacity: 0.65;
}
button:focus-visible {
  outline: 2px solid var(--aita-coral);
}
button[aria-pressed='true'] {
  color: var(--aita-coral-soft);
}
small,
h3 svg,
h3 button,
form button[type='submit'] {
  color: var(--aita-coral-text);
}
button,
input {
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
main {
  --safe: max(env(safe-area-inset-bottom), 9px);
  height: var(--height, var(--tg-height, 100dvh));
  width: min(100%, max(440px, 55dvh));
  margin: auto;
  isolation: isolate;
  position: relative;
  background: #121721;
}
main:before {
  content: '';
  position: fixed;
  inset: -70px;
  background: var(--image) center/cover;
  filter: blur(54px) brightness(0.42);
  z-index: -2;
}
.scene,
.background,
.stage,
.advance,
aside,
.scrim {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.scene,
.background {
  object-fit: cover;
  object-position: 50% 24%;
  z-index: -1;
}
/* Fit both tracks by height. The poster uses the published 768\xD71344
   frame until the actual idle metadata is available. */
.scene-viewport {
  position: absolute;
  inset: 0;
  overflow: hidden;
  z-index: -1;
  background: #121721;
}
.scene-viewport .scene {
  inset: 0 auto auto 50%;
  transform: translateX(-50%);
  width: auto;
  height: 100%;
  object-position: center;
  z-index: 0;
}
.scene-viewport img.scene {
  aspect-ratio: 4 / 7;
  object-fit: cover;
}
.scene-viewport video[loop] {
  transition: opacity 180ms ease;
}
.stage {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
}
header {
  padding: calc(env(safe-area-inset-top) + 5px) 17px 0;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--title);
  font-weight: 600;
  z-index: 1;
}
.space {
  flex: 1;
}
.advance {
  cursor: pointer;
}
.bottom {
  position: relative;
  padding: 0 8px;
  background: linear-gradient(transparent, #07091166);
}
.tools {
  display: flex;
  gap: 6px;
  justify-content: flex-end;
  margin-bottom: 8px;
}
.tools button,
header button {
  background: #121721aa;
  box-shadow: inset 0 0 0 1px #ffffff1f;
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-radius: 40px;
  width: 32px;
  height: 32px;
}
.scene-info .tools button[aria-pressed='true'] {
  color: var(--aita-coral);
}
.tools svg {
  width: 17px;
}
header button {
  width: auto;
  min-width: 44px;
  height: 44px;
  padding: 0 12px;
  background: #13182069;
  white-space: nowrap;
}
header button:has(svg) {
  padding: 0;
}
.scene-name {
  display: block;
  line-height: 44px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.line {
  position: relative;
  padding: 24px 20px var(--safe);
}
.suggestions,
.sheet,
form {
  background: #171c23e6;
  backdrop-filter: blur(48px);
  -webkit-backdrop-filter: blur(48px);
}
.line.box {
  background: var(--aita-ink);
  box-shadow: inset 0 0 0 1px rgb(248 246 242 / 14%);
  margin-bottom: max(16px, env(safe-area-inset-bottom));
  border-radius: 24px;
  padding: 24px 24px 8px;
}
@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {
  .line.box {
    background: linear-gradient(155deg, rgb(52 49 57 / 72%), rgb(36 33 41 / 82%));
    -webkit-backdrop-filter: blur(22px);
    backdrop-filter: blur(22px);
  }
}
.box .text {
  color: var(--aita-paper);
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  min-height: 0;
  line-height: 24px;
  letter-spacing: -0.02em;
  gap: 4px;
  scrollbar-width: none;
}
.box nav {
  margin: 0 -16px;
}
.box nav button {
  height: 44px;
  padding: 0 8px;
}
.line b {
  position: absolute;
  top: -12px;
  left: 20px;
  font-size: var(--meta);
  padding: 0 8px;
  line-height: 24px;
  background: var(--aita-ink-glass);
  color: var(--aita-coral-soft);
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
  text-shadow: 0 1px 3px #18131e99;
  border-radius: 7px;
}
.text {
  display: block;
  width: 100%;
  text-align: left;
  line-height: 1.65;
  min-height: 112px;
  max-height: 38dvh;
  overflow: auto;
  align-content: start;
  animation: appear 0.22s ease-out;
}
.box .text,
.narrator .aside-text,
.chat .stage,
.choice button:last-child {
  font-weight: 400;
}
.box .text em,
.bubble em {
  font-size: var(--action);
  font-weight: 300;
}
.box .text em {
  color: var(--aita-paper-muted);
  line-height: 16px;
  margin-top: 0;
}
em {
  display: block;
  color: #bbc0ca;
  font-size: 12px;
  line-height: 1.45;
  font-style: italic;
  margin-top: 4px;
}
.bottom.narrator {
  background: transparent;
}
.narrator::before {
  content: '';
  position: absolute;
  inset: auto 0 0;
  /* Zeta narrator 20rem at 16px. Our root uses 15px. */
  height: calc(320px + env(safe-area-inset-bottom, 0px));
  pointer-events: none;
  background: linear-gradient(
    to top,
    rgb(0 0 0 / 85%),
    rgb(0 0 0 / 75%) 50%,
    transparent
  );
}
.narrator .line {
  display: grid;
  border-radius: 24px;
  background: transparent;
  height: min(216px, 48dvh);
  margin-bottom: calc(16px + env(safe-area-inset-bottom, 0px));
  padding: 24px 12px 12px;
  grid-template-rows: minmax(0, 1fr) 36px;
  gap: 4px;
}
.narrator .text {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  padding-inline: 12px;
  min-height: 0;
  max-height: none;
  scrollbar-width: none;
}
.aside-text {
  white-space: pre-line;
}
.narrator .aside-text,
.log .aside-text {
  font-size: var(--body);
}
.narrator .aside-text {
  margin: 0;
  color: var(--aita-paper-muted);
  line-height: 28px;
}
.narrator nav {
  margin-top: 0;
}
.narrator nav button {
  min-width: 36px;
  height: 44px;
}
.log .aside-text {
  color: #c4c5ca;
  line-height: 1.85;
}
nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #9298a3;
  margin-top: 8px;
}
nav button:last-child {
  font-style: italic;
}
nav button {
  min-width: 48px;
  height: 42px;
  font-size: var(--meta);
}
.chat .stage {
  background: linear-gradient(
    transparent 33%,
    #12171f0a 36%,
    #12171f24 39%,
    #12171f5c 43%,
    #12171fa1 48%,
    #12171fdc 55%,
    #12171ff5 64%
  );
}
.chatBottom {
  display: flex;
  flex-direction: column;
  min-height: 0;
  max-height: min(100%, calc(100% - 60px - env(safe-area-inset-top)));
  padding: 0 10px var(--safe);
}
.bottom:not(.narrator) .scene-info .status {
  margin-bottom: 10px;
}
.scene-info {
  position: relative;
  font-weight: 400;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex: none;
}
.scene-info .tools {
  flex: none;
  margin-left: auto;
}
.scene-info .status {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  column-gap: 14px;
  font-size: 12px;
  font-weight: 300;
}
.scene-info .status span:nth-child(n + 3) {
  grid-column: 1 / -1;
}
.status {
  overflow-wrap: anywhere;
  padding: 0 8px 6px;
  font-size: var(--meta);
  text-shadow: 0 1px 5px #0009;
}
.status span {
  min-height: 20px;
}
.status svg {
  width: 15px;
  height: 15px;
  flex: none;
}
.log {
  scrollbar-width: none;
  height: 40dvh;
  min-height: 0;
  overflow: auto;
  mask-image: linear-gradient(transparent, #000 14%);
  padding: 22px 4px 4px;
  overflow-wrap: anywhere;
}
.log::-webkit-scrollbar {
  display: none;
}
.log p {
  margin: 6px 0 6px 34px;
}
.message,
.me {
  display: flex;
  gap: 8px;
  align-items: start;
  margin: 8px 0;
}
.message img {
  width: 26px;
  height: 26px;
  object-fit: cover;
  object-position: 50% 19%;
  border-radius: 50%;
}
.message > div {
  min-width: 0;
  max-width: calc(100% - 42px);
}
.reply-video {
  display: block;
  width: 100%;
  max-height: 60dvh;
}
.record {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: var(--meta);
  margin-bottom: 4px;
}
.record button:first-child {
  border-radius: 20px;
  padding: 6px 12px;
  min-width: 124px;
  justify-content: start;
  background: #303d49;
}
.record button:last-child {
  color: #bac1cd;
}
.bubble,
.me span {
  border-radius: 13px;
  background: #303e4c;
  padding: 7px 10px;
  line-height: 1.24;
  overflow-wrap: anywhere;
}
.me {
  justify-content: flex-end;
}
.me span {
  display: block;
  background: #213e70;
  max-width: 82%;
}
.me svg {
  color: var(--aita-coral-text);
}
.sending {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 48px;
  color: #bbc0ca;
  font-size: var(--meta);
  font-weight: 400;
}
aside {
  display: flex;
  align-items: end;
  z-index: 3;
}
.scrim {
  background: #03060c42;
  animation: appear 0.2s ease;
}
.reply,
.sheet {
  position: relative;
  width: 100%;
  padding: 0 5px var(--safe);
  animation: rise 0.25s ease-out;
  overflow-wrap: anywhere;
}
.reply {
  pointer-events: none;
}
.reply > * {
  pointer-events: auto;
}
.suggestions {
  border-radius: 19px;
  padding: 2px 14px 12px;
  margin-bottom: 14px;
  background: #191e25f5;
}
h3 {
  font-size: var(--meta);
  min-height: 44px;
  font-weight: 600;
}
h3 button,
h2 button {
  margin-left: auto;
  min-height: 44px;
  padding: 0 6px;
}
.choices {
  max-height: min(216px, 45dvh);
  overflow: auto;
  overscroll-behavior: contain;
}
.choice {
  display: flex;
  align-items: start;
  gap: 5px;
  min-height: 44px;
  padding: 6px 4px;
}
.suggestions h3 {
  color: #b8b8bd;
}
.suggestions h3 svg,
.suggestions h3 button,
.reply form button[aria-pressed] {
  color: inherit;
}
.suggestions h3,
.choice button:first-child {
  font-weight: 300;
}
.choice button:first-child {
  width: 54px;
  flex: none;
  padding: 3px 1px;
  border-radius: 6px;
  font-size: var(--chip);
  color: var(--aita-coral-text);
  background: color-mix(in srgb, currentColor 13%, transparent);
  position: relative;
}
.choice button:first-child:before {
  content: '';
  position: absolute;
  inset: -6px 0;
}
.choice:nth-child(2) button:first-child {
  color: #a4c8ff;
}
.choice:nth-child(3) button:first-child {
  color: #ffc587;
}
.choice:nth-child(4) button:first-child {
  color: #debaff;
}
.choice button:last-child {
  display: block;
  flex: 1;
  text-align: left;
  line-height: 1.26;
}
form {
  display: flex;
  align-items: center;
  border: 1px solid #889db943;
  border-radius: 40px;
  background: #14181df7;
  height: 48px;
  flex: none;
  padding: 0 2px;
}
form input {
  min-width: 0;
  flex: 1;
  font-size: var(--input);
  font-weight: 400;
  outline: none;
  padding: 0 10px;
  cursor: text;
}
/* Keep the focused iOS control at Safari\u2019s 16px threshold, visually 15px. */
@supports (-webkit-touch-callout: none) {
  form input:focus {
    font-size: 16px;
    transform-origin: left center;
    transform: scale(0.9375);
  }
}
input::placeholder {
  color: #93959e;
}
form button {
  width: 44px;
  height: 44px;
}
form button:first-child svg {
  border: 2px solid;
  border-radius: 50%;
  padding: 3px;
  width: 27px;
  height: 27px;
}
.sheet {
  background: #161e29f5;
  border-radius: 24px 24px 0 0;
  padding: 10px 20px calc(14px + var(--safe));
  max-height: 80%;
  overflow: auto;
}
h2 {
  font-size: var(--title);
  margin-bottom: 8px;
}
.sheet p {
  color: #cbd4dd;
  margin-bottom: 10px;
}
.toggle,
.primary {
  justify-content: space-between;
  min-height: 48px;
  width: 100%;
  border-top: 1px solid #ffffff15;
  margin-top: 8px;
}
.tabs,
.covers {
  display: flex;
  gap: 6px;
}
.tabs {
  border-radius: 13px;
  padding: 4px;
  background: #ffffff0d;
  margin: 4px 0 10px;
}
.tabs button,
.covers button {
  flex: 1;
  border-radius: 10px;
  height: 36px;
  font-size: var(--meta);
}
.tabs button[aria-pressed='true'],
.primary {
  background: var(--aita-coral);
  color: var(--aita-on-coral);
}
.primary {
  justify-content: center;
  border-radius: 16px;
}
.covers button {
  align-items: start;
  justify-content: end;
  flex-direction: column;
  height: min(45dvh, 300px);
  background-size: cover;
  background-position: center;
  padding: 12px 8px;
  font-size: var(--body);
}
.covers small {
  font-size: var(--chip);
}
.sheet:has(> .history, > .path-body) {
  min-height: 72%;
  max-height: 85%;
  display: flex;
  flex-direction: column;
}
.sheet:has(> .history) {
  overflow: hidden;
}
.history {
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
  padding: 2px 2px 0;
  border-top: 1px solid #ffffff15;
}
.history::-webkit-scrollbar {
  display: none;
}
.history p {
  margin: 14px 0 0;
  color: #f3f6fc;
  font-size: var(--body);
  line-height: 1.7;
  font-weight: 400;
  white-space: pre-wrap;
}
.history strong {
  display: block;
  font-size: var(--meta);
  font-weight: 500;
  color: var(--aita-coral-text);
  margin-bottom: 2px;
}
.history .player-line strong {
  color: #a9c8ff;
}
.history em {
  font-size: var(--action);
  font-weight: 300;
  line-height: 1.6;
  margin: 3px 0;
}
.history .aside-text {
  font-size: var(--body);
  font-weight: 400;
  line-height: 1.7;
  color: #c4c5ca;
}
output {
  position: absolute;
  top: 20%;
  left: 50%;
  transform: translateX(-50%);
  background: #141922ef;
  border-radius: 18px;
  padding: 10px 16px;
  z-index: 10;
  font-size: var(--meta);
  width: max-content;
  max-width: 90%;
}
@keyframes appear {
  from {
    opacity: 0;
  }
}
@keyframes rise {
  from {
    transform: translateY(100%);
  }
}
@media (max-height: 500px) {
  .scene-info .status {
    max-height: 24dvh;
    overflow-y: auto;
    scrollbar-width: none;
  }
  .line.box,
  .line {
    padding-top: 18px;
  }
  .box .text,
  .text {
    min-height: 0;
  }
  .choices {
    max-height: 32dvh;
  }
}
@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
  }
}
@media (height > 500px) {
  .line.box {
    height: 190px;
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
  }
}
.rewards,
.milestones summary {
  display: flex;
  align-items: center;
  gap: 10px;
}
.rewards span {
  font-size: 13px;
  border-radius: 12px;
  background: #152532c9;
  color: var(--aita-coral-text);
  padding: 4px 9px;
}
.path-body p {
  margin: 0;
  color: inherit;
  font-weight: 400;
  line-height: 1.6;
}
.path-body h3 {
  min-height: 32px;
  margin: 20px 0 4px;
  font-size: 15px;
}
.path-body {
  overflow-y: auto;
  scrollbar-width: none;
}
.path-character {
  padding-bottom: 16px;
  border-bottom: 1px solid #ffffff15;
}
.path-character h3 {
  margin-top: 0;
  font-size: 18px;
}
.path-character p {
  color: #bac4d2;
  font-size: 14px;
}
.path-character + h3 {
  margin-top: 10px;
}
.path-body > p {
  color: #cbd4dd;
}
.path-body small {
  margin-left: auto;
  font-weight: 400;
}
.milestones details {
  position: relative;
  padding: 6px 0;
}
.milestones details:not(:last-child):before {
  content: '';
  position: absolute;
  left: 13px;
  top: 44px;
  height: calc(100% - 24px);
  border-left: 1px dashed #475668;
}
.milestones summary {
  cursor: pointer;
  min-height: 48px;
}
.milestones summary::-webkit-details-marker {
  display: none;
}
.milestones summary span {
  justify-content: center;
  width: 27px;
  height: 27px;
  border: 1px solid #465466;
  border-radius: 50%;
  font-size: 13px;
}
.milestones summary > svg,
.milestones summary span,
.milestones small {
  color: #9faaba;
}
.milestones [open] summary > svg {
  transform: rotate(180deg);
}
.milestones :is(.current, .done) summary span {
  color: var(--aita-on-coral);
  background: var(--aita-coral);
  border-color: var(--aita-coral);
}
.milestones :is(.current, .done) small {
  color: var(--aita-coral-text);
}
.milestones details > div {
  margin: 0 0 12px 37px;
  color: #bac4d2;
  font-size: 14px;
}
.rewards {
  margin-top: 12px;
  flex-wrap: wrap;
}
.rewards span {
  background: #222f3e;
  color: #dbe5f2;
}
.retryVideo {
  position: absolute;
  right: 16px;
  top: calc(64px + env(safe-area-inset-top));
  z-index: 2;
  display: flex;
  gap: 8px;
}
.manual-play,
.retryVideo,
.replay {
  background: #121721aa;
  border-radius: 24px;
  padding: 8px 14px;
}
.manual-play {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 2;
  min-height: 44px;
}
.replay {
  position: absolute;
  right: 8px;
  bottom: 100%;
  font-size: 13px;
}
.stage.cinema .scene-name:disabled {
  opacity: 1;
}
.stage.cinema > :not(header),
.sheet-paused {
  visibility: hidden;
}
.chatBottom > .reply {
  padding: 0;
}
.chatBottom > .reply:has(.suggestions) {
  position: absolute;
  inset: auto 0 0;
  padding: 0 5px var(--safe);
  z-index: 4;
}
.chatBottom .scrim {
  z-index: 3;
}
.path-body img,
.path-body audio {
  max-width: 100%;
}
.covers {
  overflow-x: auto;
}
.covers button {
  flex: 1 0 42%;
}
.log .bubble {
  white-space: pre-line;
}
.scene-info .status {
  min-width: 0;
}
.chatBottom .log {
  overscroll-behavior: contain;
}
aside[hidden] {
  display: none;
}
.progress details {
  padding-block: 6px;
}
.progress .milestones summary {
  cursor: pointer;
}

.video-unlock {
  width: 100%;
  justify-content: space-between;
  padding: 11px 15px;
  gap: 14px;
  border: 1px solid color-mix(in srgb, var(--aita-coral) 20%, transparent);
  border-radius: 18px;
  background: linear-gradient(110deg, var(--aita-coral-surface), #16202beb 85%);
  -webkit-backdrop-filter: blur(24px);
  backdrop-filter: blur(24px);
  text-align: left;
  font-size: var(--body);
  font-weight: 500;
  line-height: 1.45;
}
.video-unlock + .video-unlock,
.path-body .video-unlock,
.log .video-unlock {
  margin-top: 10px;
}
.unlock-copy {
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.unlock-label {
  color: var(--aita-coral-text);
  font-size: 12px;
  font-weight: 400;
  gap: 5px;
}
.unlock-play {
  justify-content: center;
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--aita-coral);
  color: var(--aita-on-coral);
  padding-left: 2px;
}

.scene-info:has(.reward-tool) .status {
  column-gap: 8px;
  padding-right: 4px;
  line-height: 1.5;
  text-wrap: pretty;
}
.scene-info:has(.reward-tool) .status svg {
  flex-shrink: 0;
}
.scene-info .tools > button {
  position: relative;
}
.new-award {
  position: absolute;
  top: -6px;
  right: -3px;
  font-size: 10px;
  background: var(--aita-ink);
  padding: 1px 3px;
  border-radius: 6px;
}
.reward-tool {
  width: 32px;
  justify-content: center;
}
.reward-tool button {
  flex: none;
}
.unlock-notice {
  position: absolute;
  z-index: 2;
  inset: calc(62px + env(safe-area-inset-top)) 16px auto;
  max-width: 324px;
  margin: auto;
}
.unlock-notice button {
  width: 100%;
  padding: 10px 16px 10px 10px;
  background: linear-gradient(110deg, #35302aeb, #151a23ee 52%);
  border-radius: 20px;
  box-shadow:
    inset 0 0 0 1px #ffe4ac38,
    0 6px 22px #06090d44;
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  gap: 12px;
  text-align: left;
}
.trophy {
  flex: none;
  justify-content: center;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  background: #ffda8e1f;
  color: #ffdb93;
}
.notice-copy {
  flex: 1;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  overflow-wrap: anywhere;
}
.notice-copy span {
  color: #ffdb93;
  font-size: 12px;
  font-weight: 400;
}
.reward-cards {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}
.reward-cards figure {
  margin: 0;
  flex: 0 0 100%;
  scroll-snap-align: center;
  text-align: center;
}
.reward-cards img {
  width: 100%;
  max-height: 57dvh;
  object-fit: contain;
  border-radius: 16px;
  margin-bottom: 8px;
}
@media (prefers-reduced-motion: no-preference) {
  .reward-tool.arriving {
    animation: reward-arrive 480ms cubic-bezier(0.2, 0.7, 0.3, 1) both;
  }
  @keyframes reward-arrive {
    from {
      width: 0;
      margin-left: -6px;
      transform: scale(0);
      opacity: 0;
    }
    72% {
      width: 32px;
      margin-left: 0;
      transform: scale(1.12);
      opacity: 1;
    }
    to {
      width: 32px;
      margin-left: 0;
      transform: scale(1);
    }
  }
  .unlock-notice {
    animation: achievement-in 4500ms ease both;
  }
  @keyframes achievement-in {
    0%,
    100% {
      opacity: 0;
      transform: translateY(-14px) scale(0.94);
    }
    8%,
    92% {
      opacity: 1;
      transform: none;
    }
  }
}
`;var iu=Y(xe());function dc(){return(0,iu.jsxs)("svg",{viewBox:"0 0 24 24",height:"17",fill:"none",stroke:"currentColor",strokeWidth:"1.8","aria-hidden":"true",children:[(0,iu.jsx)("path",{d:"M12 15 6.8 9.9C3 6 8.1 1.8 12 5.3 15.9 1.8 21 6 17.2 9.9Z"}),(0,iu.jsx)("circle",{cx:"4",cy:"19",r:"2"}),(0,iu.jsx)("path",{d:"M6 19h12"}),(0,iu.jsx)("circle",{cx:"20",cy:"19",r:"2"})]})}var wl=Y(xe());function Vn({name:e,url:a,play:t}){return(0,wl.jsxs)("button",{type:"button",className:"video-unlock","aria-label":`\u64AD\u653E\u5DF2\u89E3\u9501\u7684\u5956\u52B1\u89C6\u9891\u300C${e}\u300D`,onClick:()=>t(a),children:[(0,wl.jsxs)("span",{className:"unlock-copy",children:[(0,wl.jsxs)("span",{className:"unlock-label",children:[(0,wl.jsx)(bl,{size:13,strokeWidth:1.7}),"\u5956\u52B1\u89C6\u9891\u5DF2\u89E3\u9501"]}),e]}),(0,wl.jsx)("span",{className:"unlock-play",children:(0,wl.jsx)(Za,{size:15,fill:"currentColor"})})]})}var Ht=Y(pa());function LL(e,a,t){if(t.session!==e||t.mode==="unchanged"||!t.history?.length)return a;let l=a.at(-1)?.sequence??-1,u=t.history.filter(o=>Number.isInteger(o.sequence)&&o.turn?.blocks?.length&&(t.mode==="page"?o.sequence<a[0].sequence:o.sequence>l));return u.length?Array.from(new Map([...a,...u].map(o=>[o.sequence,o])).values()).sort((o,n)=>o.sequence-n.sequence):a}async function vL(e,a,t){if(!/^[\w-]+$/.test(e)||t!==void 0&&!/^[\w-]+$/.test(t))throw Error();let l=await fetch("/v1/story/achievements/"+e+(t?"/"+t+"/claim":""),{method:t?"POST":"GET",signal:a,cache:"no-store"});if(!l.ok)throw Error();let u=await l.json();if(t&&(u.id!==t||u.status!=="claimed"))throw Error();return t?[u]:u.achievements.filter(o=>o.status!=="locked")}function jr(e,a){if(!/^[\w-]+$/.test(e))return[];let t=new Set;return a.flatMap(({turn:l})=>(l.node_unlocks??[]).flatMap(u=>!u.video||!/^[a-z0-9][a-z0-9-]{0,63}$/.test(u.id)||t.has(u.id)?[]:(t.add(u.id),[{name:u.name,url:window.readerBridge.nodeVideo(u.id)}])))}function Xn(e,a){return!e||a.status!=="claimed"||!/^[\w-]+$/.test(a.id)?[]:a.rewards.flatMap((t,l)=>t.path===`/story/achievements/${e}/${a.id}/reward/${l}`?[{...t,url:"/v1"+t.path}]:[])}var j=Y(xe());function yL(e,a,t){let[l,u]=(0,Ht.useState)([]),[o,n]=(0,Ht.useState)(!1),[f,r]=(0,Ht.useState)(!1),i=(0,Ht.useRef)(null);async function p(h){if(!e||i.current)return;let s=new AbortController;i.current=s,r(!0),n(!1);try{let c=await vL(e,s.signal,h);s.signal.aborted||(h&&c[0]?.status==="claimed"&&t(c[0]),u(v=>h?v.map(b=>b.id===h?c[0]:b):c))}catch{s.signal.aborted||n(!0)}finally{i.current===s&&(i.current=null,r(!1))}}return(0,Ht.useEffect)(()=>(p(),()=>{i.current?.abort(),i.current=null}),[e]),(0,Ht.useEffect)(()=>{a&&p()},[a]),{items:l,busy:f,error:o,load:p}}function sc({history:e,character:a,play:t,state:l}){let u=e.at(-1)?.turn.objective,{items:o,busy:n,error:f,load:r}=l;return(0,j.jsxs)("div",{className:"progress",children:[!u&&!n&&!f&&!o.length&&(0,j.jsx)("p",{children:"\u6682\u65E0\u5267\u60C5\u8FDB\u5EA6"}),u&&(0,j.jsxs)(j.Fragment,{children:[(0,j.jsx)("h3",{children:"\u653B\u7565\u76EE\u6807"}),(0,j.jsx)("p",{children:u.current?u.task?.title||u.current.title:"\u76EE\u6807\u5DF2\u5B8C\u6210"}),(0,j.jsxs)("h3",{children:["\u5267\u60C5\u8282\u70B9"," ",(0,j.jsxs)("small",{children:[u.completed," / ",u.total]})]}),(0,j.jsxs)("div",{className:"milestones",children:[e.map(i=>{let p=i.turn.objective,h=p?.resolved;return!h||p?.plan!==u.plan||!i.turn.blocks[h.block]?null:(0,j.jsxs)("details",{className:"done",children:[(0,j.jsxs)("summary",{children:[(0,j.jsx)("span",{children:"\u2713"}),h.title,(0,j.jsx)("small",{children:"\u5DF2\u5B8C\u6210"})]}),(0,j.jsx)("p",{children:i.turn.blocks[h.block].text})]},i.sequence)}),u.current&&(0,j.jsxs)("details",{className:"current",children:[(0,j.jsxs)("summary",{children:[(0,j.jsx)("span",{children:"\xB7"}),u.current.title,(0,j.jsx)("small",{children:"\u8FDB\u884C\u4E2D"})]}),(0,j.jsx)("div",{children:u.task?.suggestion||u.task?.title||u.current.title})]})]})]}),f&&(0,j.jsx)("button",{onClick:()=>r(),children:"\u91CD\u65B0\u67E5\u8BE2\u6210\u5C31"}),o.map(i=>(0,j.jsxs)("section",{children:[(0,j.jsx)("h3",{children:i.name}),i.status==="claimable"?(0,j.jsx)("button",{className:"primary",disabled:n,onClick:()=>r(i.id),children:"\u9886\u53D6\u5956\u52B1"}):(0,j.jsxs)(j.Fragment,{children:["\u5DF2\u9886\u53D6",Xn(a,i).map(p=>{let h=p.url;return p.kind==="reward_video"?(0,j.jsx)(Vn,{name:p.name,url:h,play:t},p.path):(0,j.jsxs)("div",{children:[(0,j.jsx)("p",{children:p.name}),p.kind==="reward_voice"?(0,j.jsx)("audio",{controls:!0,preload:"none",src:h}):p.kind==="reward_card"?(0,j.jsx)("img",{src:h,alt:p.name}):null]},p.path)})]})]},i.id))]})}var CL=Y(pa());var pt=Y(xe());function cc({notice:e,dismiss:a,open:t,title:l}){return(0,CL.useEffect)(()=>{let u=window.setTimeout(()=>a(null),4500);return()=>clearTimeout(u)},[e,a]),(0,pt.jsx)("div",{className:"unlock-notice",role:"status",children:(0,pt.jsxs)("button",{onClick:t,children:[(0,pt.jsx)("span",{className:"trophy",children:(0,pt.jsx)(Gn,{size:22,strokeWidth:1.7})}),(0,pt.jsxs)("span",{className:"notice-copy",children:[(0,pt.jsx)("span",{children:e.label}),l]}),e.video?(0,pt.jsx)(Za,{size:17,fill:"currentColor"}):(0,pt.jsx)(yl,{size:18})]})})}var Al=Y(xe());function pc({video:e,cards:a,added:t,order:l,replay:u,viewCards:o}){return(0,Al.jsx)(Al.Fragment,{children:l.map(n=>{let f=n==="video";if(f?!e:!a)return null;let r=t.indexOf(n);return(0,Al.jsx)("span",{className:r<0?"reward-tool":"reward-tool arriving",style:{animationDelay:r>0?"140ms":"0ms"},children:(0,Al.jsx)("button",{"aria-label":f?"\u91CD\u64AD\u89C6\u9891":"\u67E5\u770B\u5361\u724C",onClick:f?u:o,children:f?(0,Al.jsx)(Un,{}):(0,Al.jsx)(En,{})})},n)})})}var He=Y(pa()),Qa=Y(xe());function mc({image:e,imageFailed:a,idle:t,intro:l,location:u,playing:o,paused:n,muted:f=!1,back:r,stop:i,fail:p}){let h=(0,He.useRef)(null),s=(0,He.useRef)(null),[c,v]=(0,He.useState)(),[b,D]=(0,He.useState)(!1),[m,d]=(0,He.useState)(""),[g,x]=(0,He.useState)(0),w=(0,He.useRef)({fail:p,stop:i});w.current={fail:p,stop:i},(0,He.useEffect)(()=>{if(n)return;let re=[h.current,s.current].map(X=>{if(!X)return;let Le;function Je(){clearTimeout(Le),Le=window.setTimeout(()=>{!X||X.paused||X.ended||document.hidden||(X===h.current?d(t||""):X===s.current&&(w.current.fail("\u89C6\u9891\u52A0\u8F7D\u8D85\u65F6"),w.current.stop()))},8e3)}return Je(),X.addEventListener("timeupdate",Je),()=>{clearTimeout(Le),X.removeEventListener("timeupdate",Je)}});return()=>re.forEach(X=>X?.())},[t,l,n,o,g]);let B=(0,He.useRef)(0);function T(R,re){cancelAnimationFrame(B.current);let X=s.current;if(!X)return;let Le=3,Je=Number(X.style.opacity||0),Se=0;function Be(){X&&(X.style.opacity=String(Je+(R-Je)*++Se/Le),Se<Le?B.current=requestAnimationFrame(Be):re?.())}B.current=requestAnimationFrame(Be)}let I=(0,He.useRef)(!1),q=(0,He.useRef)(!1);function E(){I.current=!0;let R=h.current;R&&(R.pause(),R.currentTime>0&&(R.currentTime=0))}function P(){if(q.current)return;q.current=!0,D(!1),s.current?.pause(),cancelAnimationFrame(B.current),E();let R=performance.now()+1200;function re(){let X=h.current;if(X&&!X.error&&(X.seeking||X.readyState<2)&&performance.now()<R){B.current=requestAnimationFrame(re);return}T(0,w.current.stop)}re()}return(0,He.useEffect)(()=>{if(!(!r||!o))return r.current=P,()=>{r.current=null}},[r,o,i]),(0,He.useEffect)(()=>{o||(I.current=!1,q.current=!1);let R=h.current;if(R){if(I.current){E();return}n?R.pause():R.play().catch(()=>{I.current||!R.paused||document.hidden||R!==h.current||d(t||"")})}},[n,t,g,o]),(0,He.useEffect)(()=>{let R=s.current;if(!R||q.current)return;let re=!0;return n?R.pause():R.play().catch(()=>{re&&D(!0)}),()=>{re=!1}},[o,n,l]),(0,He.useEffect)(()=>()=>cancelAnimationFrame(B.current),[o,l]),(0,Qa.jsxs)(Qa.Fragment,{children:[(0,Qa.jsxs)("div",{className:"scene-viewport",children:[e&&(0,Qa.jsx)("img",{className:"scene",src:e,style:{aspectRatio:c&&c.src===t?String(c.ratio):void 0},alt:u,onError:()=>a?.(e)},e),t&&m!==t&&(0,Qa.jsx)("video",{className:"scene",ref:h,onLoadedMetadata:({currentTarget:R})=>{R.videoWidth&&R.videoHeight&&v({src:t,ratio:R.videoWidth/R.videoHeight})},muted:!0,playsInline:!0,loop:!0,preload:"auto",src:t,style:{opacity:0},onLoadedData:R=>{I.current&&(R.currentTarget.style.opacity="1")},onPlaying:R=>R.currentTarget.style.opacity="1",onError:()=>d(t)},t),o&&l&&(0,Qa.jsx)("video",{className:"scene intro",ref:s,muted:f,style:{opacity:0},playsInline:!0,src:l,onPlaying:()=>{D(!1),q.current||T(1,E)},onEnded:P,onError:()=>{p("\u89C6\u9891\u6682\u4E0D\u53EF\u7528"),i()}})]}),t&&m===t&&!o&&(0,Qa.jsx)("button",{className:"retryVideo",onClick:()=>{d(""),x(R=>R+1)},children:"\u91CD\u8BD5\u5F85\u673A\u89C6\u9891"}),o&&l&&b&&(0,Qa.jsx)("button",{className:"manual-play",onClick:()=>s.current?.play().catch(()=>D(!0)),children:"\u64AD\u653E"})]})}var Zr=class{groups=new Map;ingest(a){if(a.type==="voice.reset"){this.clear();return}let t=a.segment;if(!Number.isInteger(t)||t<0||t>=8)return;a.type==="voice.transcript"&&a.blocks?.length&&!this.groups.has(t)&&this.groups.set(t,{blocks:a.blocks,parts:[]});let l=this.groups.get(t);if(!(!l||l.failed||l.url)){if(a.type==="voice.chunk"&&a.audio)try{l.parts.push(Uint8Array.from(atob(a.audio),u=>u.charCodeAt(0)))}catch{l.failed=!0}(a.type==="voice.end"||a.type==="voice.error")&&(a.type==="voice.end"&&l.parts.length?l.url=URL.createObjectURL(new Blob(l.parts,{type:"audio/mpeg"})):l.failed=!0,l.parts=[])}}at(a,t){for(let[l,u]of this.groups){let o=Array.from(this.groups).filter(([f])=>f<l).reduce((f,[,r])=>f+r.blocks.length,0),n=u.blocks.findIndex(f=>f.speaker);if(t===o+Math.max(0,n)&&u.blocks.every((f,r)=>f.text===a[o+r]?.text&&f.speaker===a[o+r]?.speaker))return u}}clear(){for(let a of this.groups.values())a.url&&URL.revokeObjectURL(a.url);this.groups.clear()}};function SL(e,a,t){let l=new Map;if(!/^[\w-]+$/.test(e))return l;let u=new Map;for(let{sequence:o,turn:{blocks:n}}of a){let f=[];n.forEach((r,i)=>{r.speaker&&f.length<8&&f.push(i)}),!f.length&&n.length&&f.push(0),f.forEach((r,i)=>u.set(o+":"+i,{index:r,blocks:n.slice(i?r:0,f[i+1])}))}for(let o of t){let n=u.get(o.sequence+":"+o.segment);!n||!o.audio_id||!/^[\w-]+$/.test(o.audio_id)||n.blocks.length!==o.blocks?.length||n.blocks.every((f,r)=>f.text===o.blocks[r]?.text&&f.speaker===o.blocks[r]?.speaker)&&l.set(o.sequence+":"+n.index,"/v1/story/voice/"+e+"/"+o.audio_id)}return l}var H=Y(pa());var Ke=Y(pa());var ee=Y(xe());function gc({session:e,visible:a,sendingAudio:t,name:l,characterName:u,record:o,draft:n,setDraft:f,send:r,dismiss:i}){let[p,h]=(0,Ke.useState)(!o&&!n),[s,c]=(0,Ke.useState)([]),v=(0,Ke.useRef)(null),[b,D]=(0,Ke.useState)(""),[m,d]=(0,Ke.useState)(""),g=(0,Ke.useRef)(null),x=(0,Ke.useRef)(null),w=(0,Ke.useRef)(!1);function B(){g.current?.abort(),g.current=null,D(""),d("")}function T(P=n){B(),h(!1),f(P),w.current=!0}(0,Ke.useEffect)(()=>{!p&&w.current&&(x.current?.focus(),w.current=!1)},[p,n]);async function I(P=!1,R=[]){if(g.current||P&&n)return;let re=new AbortController;g.current=re;let{signal:X}=re;d(""),D(P?"\u6B63\u5728\u4EE3\u5199\u2026":"\u6B63\u5728\u6784\u601D\u56DE\u590D\u2026");let Le=0,Je=window.setTimeout(()=>{re===g.current&&(B(),Le||d(P?"\u4EE3\u5199\u8D85\u65F6":"\u5EFA\u8BAE\u52A0\u8F7D\u8D85\u65F6"))},2e4);try{let Se=await Pn("suggestions",{session:e,player_name:l,...P?{mode:"impersonate"}:{previous:R}},X);if(P){let{draft:Be}=await Se.json();if(X.aborted)return;if(typeof Be!="string"||!Be.trim()||Be.length>500)throw Error("\u6682\u65F6\u65E0\u6CD5\u4EE3\u5199\uFF0C\u8BF7\u91CD\u8BD5");T(Be.trim())}else{if(!Se.body)throw Error("\u6682\u65F6\u65E0\u6CD5\u751F\u6210\u5EFA\u8BAE");for await(let Be of sL(Se.body)){if(X.aborted)return;let mt=++Le===1;mt&&v.current&&(v.current.scrollTop=0),c(Tl=>mt?[Be]:[...Tl,Be])}}}catch(Se){!X.aborted&&Le<2&&d(Se instanceof Error?Se.message:"\u751F\u6210\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5")}finally{clearTimeout(Je),g.current===re&&(g.current=null,D(""))}}(0,Ke.useEffect)(()=>{p&&!s.length&&I()},[p]),(0,Ke.useEffect)(()=>()=>{g.current?.abort(),g.current=null},[]),(0,Ke.useEffect)(()=>{o?(B(),h(!1)):!n&&!p&&(B(),h(!0))},[o]);function q(P){B(),r(P)}if((0,Ke.useEffect)(()=>{a&&!o&&!n&&h(!0)},[a]),!a)return null;function E(){B(),h(!1),i?.()}return(0,ee.jsxs)(ee.Fragment,{children:[o&&p&&(0,ee.jsx)("button",{className:"scrim","aria-label":"\u5173\u95ED\u5F39\u5C42",onClick:E}),(0,ee.jsxs)("div",{className:"reply",children:[p&&(0,ee.jsxs)("section",{className:"suggestions","aria-label":"\u56DE\u590D\u5EFA\u8BAE",children:[(0,ee.jsxs)("h3",{children:[(0,ee.jsx)(qt,{size:16,fill:"currentColor"}),"\u56DE\u590D\u5EFA\u8BAE",(0,ee.jsx)("button",{disabled:!!b,onClick:()=>{I(!1,s.map(P=>P.text))},children:m?"\u91CD\u8BD5":"\u6362\u4E00\u6279"})]}),(0,ee.jsxs)("div",{className:"choices",ref:v,children:[!s.length&&b&&(0,ee.jsx)("p",{role:"status",children:b}),s.map((P,R)=>(0,ee.jsxs)("div",{className:"choice",children:[(0,ee.jsx)("button",{"aria-label":"\u7F16\u8F91\u5EFA\u8BAE"+(R+1),onClick:()=>n?d("\u5DF2\u6709\u8349\u7A3F\uFF0C\u8BF7\u5148\u53D1\u9001\u6216\u6E05\u7A7A"):T(P.text),children:P.label||"\u7F16\u8F91"}),(0,ee.jsx)("button",{disabled:t,onClick:()=>q(P.text),children:P.text})]},R))]})]}),m&&(0,ee.jsx)("div",{role:"alert",children:m}),(0,ee.jsxs)("form",{onSubmit:P=>{P.preventDefault(),n.trim()&&!t&&(B(),r())},children:[(0,ee.jsx)("button",{type:"button",disabled:!0,"aria-label":"\u8BED\u97F3\u8F93\u5165\u6682\u672A\u5F00\u653E",children:(0,ee.jsx)(lu,{size:19})}),(0,ee.jsx)("input",{ref:x,value:n,maxLength:500,"aria-label":"\u81EA\u5DF1\u8F93\u5165",placeholder:!p&&b||(u?"\u548C"+u+"\u8BF4\u70B9\u4EC0\u4E48":"\u8BF4\u70B9\u4EC0\u4E48"),onChange:P=>{B(),h(!1),f(P.target.value)}}),!n&&(!p&&b?(0,ee.jsx)("button",{type:"button","aria-label":"\u53D6\u6D88\u4EE3\u5199",onClick:B,children:(0,ee.jsx)(nu,{})}):(0,ee.jsx)("button",{type:"button","aria-label":"\u4EE3\u6211\u5199",onClick:()=>{B(),h(!1),I(!0)},children:(0,ee.jsx)(ou,{size:21,strokeWidth:1.5})})),(0,ee.jsx)("button",{type:"button","aria-pressed":p,"aria-label":p?"\u6536\u8D77\u5EFA\u8BAE":"\u56DE\u590D\u5EFA\u8BAE",onClick:()=>{p?E():(B(),h(!0))},children:p?(0,ee.jsx)(uu,{size:23,strokeWidth:1.5}):(0,ee.jsx)(qt,{size:21,strokeWidth:1.5})}),n.trim()&&(0,ee.jsx)("button",{disabled:t,"aria-label":"\u53D1\u9001",type:"submit",children:(0,ee.jsx)(_n,{})})]})]})]})}var L=Y(xe());function bL({speaker:e,text:a,action:t,player:l=!1}){let u=a.split(/(（[^（）]+）|\([^()]+\))/u);return(0,L.jsxs)("p",{className:l?"player-line":void 0,children:[(0,L.jsx)("strong",{children:e}),u.map((o,n)=>o.trim()?n%2&&(!u[n-1].trim()||!u[n+1].trim())?(0,L.jsx)("em",{children:o},n):o:null),t&&(0,L.jsx)("em",{children:t})]})}function hc({story:e,name:a,fresh:t,exit:l,begin:u,openingsHero:o,busy:n,openingError:f}){let r=(0,H.useRef)(null);(0,H.useEffect)(()=>{if(!navigator.standalone)return;let S=r.current,k=()=>{S.style.removeProperty("height");let Z=screen.height-S.clientHeight,We=parseFloat(getComputedStyle(S.querySelector("header")).paddingTop);Math.abs(screen.width-S.clientWidth)<2&&Z>0&&Math.abs(Z-We)<2&&(S.style.height=screen.height+"px")};return k(),window.addEventListener("resize",k),()=>window.removeEventListener("resize",k)},[]);let[i,p]=(0,H.useState)(e.history),[h,s]=(0,H.useState)(null),c=i.at(-1),v=c.turn,b=h??v.blocks,D=fu(b),m="cursor."+e.session+"."+c.sequence,[d,g]=(0,H.useState)(()=>t?0:Math.max(0,D.filter(S=>S.raw<=Number(sessionStorage.getItem(m)||0)).length-1)),[x,w]=(0,H.useState)(()=>sessionStorage.getItem("aita.status")!=="off"),[B,T]=(0,H.useState)(""),[I,q]=(0,H.useState)(""),[E,P]=(0,H.useState)(document.hidden),[R,re]=(0,H.useState)(()=>sessionStorage.getItem("aita.mode")==="record"),[X,Le]=(0,H.useState)(window.readerBridge.draft),[Je,Se]=(0,H.useState)(""),{intro:Be,image:mt,fallbackImage:Tl,idle:Qr,portrait:ca,place:gt}=rL(e,v,i),[Ha,Kr]=(0,H.useState)([]),ht=[mt,Tl,ca].find(S=>S&&!Ha.includes(S)),[Nt,Co]=(0,H.useState)(""),[_t,kl]=(0,H.useState)(!1),[Te,So]=(0,H.useState)(!!(t&&Be&&e.story_media?.opening_video?.autoplay)),[Ml,Na]=(0,H.useState)(null),[Dl,C]=(0,H.useState)([]),[O,be]=(0,H.useState)(["video","card"]);function xt(S){be(k=>[...k.filter(Z=>!S.includes(Z)),...S]),C(S)}let[Lt,Ye]=(0,H.useState)(""),Yn=e.character_id||e.character?.id,jn=yL(Yn,I==="\u5267\u60C5\u8FDB\u5EA6",S=>{let k=Xn(Yn,S),Z=k.find(Re=>Re.kind==="reward_video"),We=[];Z&&(Ye(Z.url),We.push("video")),k.some(Re=>Re.kind==="reward_card")&&We.push("card"),xt(We),Na({label:"\u5956\u52B1\u5DF2\u9886\u53D6",title:S.name,video:Z?.url})}),yc=jn.items.flatMap(S=>Xn(Yn,S)),Cc=yc.filter(S=>S.kind==="reward_card"),Jr=[...yc.filter(S=>S.kind==="reward_video"),...jr(e.session,i)],Wr=Jr.find(S=>S.url===Lt)?.url||Jr.at(-1)?.url,Zn=!I&&!E&&!Te;(0,H.useEffect)(()=>{if(!Zn||!Dl.length)return;let S=window.setTimeout(()=>C([]),850);return()=>clearTimeout(S)},[Zn,Dl]);let[Qn,kL]=(0,H.useState)(!1),Kn=(0,H.useRef)(null);(0,H.useEffect)(()=>{let S=ru()?.BackButton;if(!S)return;let k=()=>{if(Te){Kn.current?.();return}if(I){q("");return}l()};return S.show(),S.onClick(k),()=>S.offClick(k)},[Te,I,l]);let bo=(0,H.useRef)(null),[wa,Sc]=(0,H.useState)(window.readerBridge.voice);(0,H.useEffect)(()=>window.readerBridge.remember(X,wa),[X,wa]);let[du]=(0,H.useState)(()=>new Zr),[ML,bc]=(0,H.useState)(!1),[,DL]=(0,H.useState)(0),Jn=(0,H.useRef)(null),[$r,su]=(0,H.useState)(""),[BL,Ft]=(0,H.useState)(!1),[Ic,Wn]=(0,H.useState)(""),[wc,RL]=(0,H.useState)(new Map);(0,H.useEffect)(()=>{if(!wa&&!R||!i.some(ie=>ie.sequence>0))return;let S=new AbortController,{signal:k}=S,Z,We=[4e3,11e3,2e4];async function Re(ie){try{let Oe=await Ut("voice/manifest",{session:e.session},k);if(k.aborted)return;let Fa=SL(e.session,i,Oe.segments);RL(Fa);let mu=Math.min(8,v.blocks.filter(gu=>gu.speaker).length||1);if(v.blocks.filter((gu,UL)=>Fa.has(c.sequence+":"+UL)).length>=mu)return}catch{}!k.aborted&&ie<We.length&&(Z=window.setTimeout(()=>Re(ie+1),We[ie]))}return Re(0),()=>{S.abort(),window.clearTimeout(Z)}},[R,wa,e.session,i]);function Ac(S,k){return(S===c&&h===null?du.at(S.turn.blocks,k)?.url:void 0)||wc.get(S.sequence+":"+k)}let $n=D[d]?.raw??0,OL=du.at(b,$n),Aa=wa?R?Ic||void 0:h===null?Ac(c,$n):OL?.url:void 0;function Tc(){Jn.current?.pause(),Aa&&su(Aa)}let kc=wa&&!E&&!Te&&!I&&(!R||!!Ic);(0,H.useEffect)(()=>{let S=Jn.current;if(!S)return;if(!kc||!Aa||$r===Aa){S.pause();return}let k=!0;return Ft(!1),S.play().catch(()=>{k&&S.paused&&!S.ended&&Ft(!0)}),()=>{k=!1,S.pause()}},[kc,Aa,$r]);let _a=D[d],Ka=h!==null,ei=d>=D.length-1;function Io(S){g(S)}function ai(){_a&&(ei?!Ka&&!v.camp&&q("\u56DE\u5E94"):Io(d+1))}function EL(){So(!1),Co("")}(0,H.useEffect)(()=>{let S=()=>P(document.hidden);return document.addEventListener("visibilitychange",S),()=>{document.removeEventListener("visibilitychange",S),bo.current?.abort(),du.clear()}},[]),(0,H.useEffect)(()=>{Ka||sessionStorage.setItem(m,String($n))},[$n,Ka,m]);async function zL(S){let k=S??X.trim();if(!k||bo.current||v.camp)return;let Z=new AbortController;bo.current=Z,Tc(),Wn(""),du.clear(),su(""),Ft(!1),bc(wa);let We=!1;T(k),q(""),S||Le(""),Se(""),s([]),Io(0);try{let Re=await Pn("say",{session:e.session,text:k,player_name:a,voice:wa},Z.signal);if(!Re.body)throw Error("\u6CA1\u6709\u6536\u5230\u56DE\u590D");for await(let ie of dL(Re.body,wa?Oe=>{Z.signal.aborted||(du.ingest(Oe),Oe.type!=="voice.chunk"&&DL(Fa=>Fa+1))}:void 0)){if(Z.signal.aborted)return;if(ie.entry){if(ie.session&&ie.session!==e.session||!Number.isInteger(ie.entry.sequence)||ie.entry.sequence<=c.sequence)throw Error("\u5267\u60C5\u5DF2\u66F4\u65B0");let Oe=jr(e.session,[ie.entry])[0],Fa=ie.entry.turn.objective?.resolved,mu=ie.unlocks?.[0];mu&&(kl(!0),jn.load()),Oe?(Ye(Oe.url),xt(["video"]),Na({label:"\u5956\u52B1\u89C6\u9891\u5DF2\u89E3\u9501",title:Oe.name,video:Oe.url})):(mu||Fa)&&Na({label:mu?"\u6210\u5C31\u5DF2\u89E3\u9501":"\u91CC\u7A0B\u7891\u8FBE\u6210",title:Fa?.title||"\u524D\u5F80\u5267\u60C5\u8FDB\u5EA6\u9886\u53D6\u5956\u52B1",achievement:mu}),We=!0,p(gu=>[...gu,{...ie.entry,choice:k}]),g(gu=>Math.min(gu,fu(ie.entry.turn.blocks).length-1)),s(null)}else ie.preview&&(ie.retry&&Io(0),s(ie.preview),g(Oe=>Math.min(Oe,Math.max(0,fu(ie.preview).length-1))))}}catch(Re){if(Z.signal.aborted)return;if(We){Se("\u8BED\u97F3\u4E2D\u65AD\uFF0C\u6B63\u6587\u5DF2\u4FDD\u5B58");return}du.clear();try{let Oe=await Ut("resume",{session:e.session,sync:!0},Z.signal);if(Z.signal.aborted)return;let Fa=LL(e.session,i,Oe);if(Fa.at(-1).sequence>c.sequence){p(Fa),Io(0),s(null),Se("\u5DF2\u6062\u590D\u6700\u65B0\u5267\u60C5"),Fa.at(-1)?.choice!==k&&Le(k);return}}catch(Oe){if(Z.signal.aborted)return;if(Oe instanceof Error&&Oe.message==="\u6545\u4E8B\u4E0D\u53EF\u7528"){l();return}}s(null);let ie=fu(v.blocks);g(ie.length-1),sessionStorage.getItem("aita.mode")!=="record"&&q("\u56DE\u5E94"),Le(Oe=>Oe||(S??X)),Se(Re instanceof Error?Re.message:"\u53D1\u9001\u5931\u8D25")}finally{bo.current===Z&&(bo.current=null,bc(!1))}}let ef=(0,H.useRef)(null);(0,H.useEffect)(()=>{ef.current&&(ef.current.scrollTop=ef.current.scrollHeight)},[R,i,h,wc]);let[ti,qL]=(0,H.useState)(new Set),cu=v.status,af=e.character,Bl=o??af,li=af?.name||Bl?.name||v.blocks.find(S=>S.speaker)?.speaker,tf=_a&&(!_a.speaker||_a.direction);function Mc(S){return jr(e.session,S).map(k=>(0,L.jsx)(Vn,{...k,play:wo},k.url))}let pu=()=>q("");function wo(S){r.current?.querySelectorAll("aside audio").forEach(k=>{k instanceof HTMLAudioElement&&k.pause()}),Na(null),Jr.some(k=>k.url===S)&&Ye(S),Co(S),So(!0)}function Dc(S){let k=Jn.current;k&&(Sc(!0),Wn(S),su(""),Ft(!1),k.getAttribute("src")!==S&&(k.src=S),k.currentTime=0,k.play().catch(()=>{k.paused&&!k.ended&&Ft(!0)}))}let Bc=(0,L.jsxs)("div",{className:"scene-info",children:[x&&cu&&(0,L.jsxs)("div",{className:"status",children:[(0,L.jsxs)("span",{children:[(0,L.jsx)(zn,{}),cu.affinity]}),(0,L.jsxs)("span",{children:[(0,L.jsx)(ho,{}),cu.mood]}),cu.thought&&(0,L.jsxs)("span",{children:[(0,L.jsx)(qn,{}),cu.thought]})]}),(0,L.jsxs)("div",{className:"tools",children:[cu&&(0,L.jsx)("button",{"aria-label":"\u89D2\u8272\u72B6\u6001","aria-pressed":x,onClick:()=>{sessionStorage.setItem("aita.status",x?"off":"on"),w(!x)},children:(0,L.jsx)(ho,{})}),(0,L.jsx)("button",{"aria-label":"\u56DE\u770B\u5267\u60C5",onClick:()=>q("\u5267\u60C5\u56DE\u987E"),children:(0,L.jsx)(Ua,{})}),(0,L.jsxs)("button",{"aria-label":"\u5267\u60C5\u8FDB\u5EA6",onClick:()=>{kl(!1),Na(null),q("\u5267\u60C5\u8FDB\u5EA6")},children:[(0,L.jsx)(dc,{}),_t&&(0,L.jsx)("small",{className:"new-award",children:"\u65B0"})]}),(0,L.jsx)(pc,{video:Wr,cards:Cc.length>0,order:O,added:Zn?Dl:[],replay:()=>Wr&&wo(Wr),viewCards:()=>{Na(null),q("\u6536\u85CF\u5361\u724C")}})]})]}),Rc=!Ka&&!v.camp&&(0,L.jsx)(gc,{visible:R||I==="\u56DE\u5E94",sendingAudio:ML,session:e.session,name:a,characterName:li,record:R,draft:X,setDraft:Le,send:zL,dismiss:R?void 0:pu},m);function Oc(S,k=!1){return(0,L.jsxs)("div",{children:[S.choice&&(0,L.jsxs)("div",{className:"me",children:[(0,L.jsx)("span",{children:S.choice}),(0,L.jsx)(zt,{})]}),fu(S.turn.blocks).map(Z=>{if(!Z.speaker||Z.direction)return(0,L.jsx)("p",{children:(0,L.jsx)("em",{className:"aside-text",children:Z.text})},Z.raw);let We=k?void 0:Ac(S,Z.raw),Re=S.sequence+":"+Z.raw;return(0,L.jsxs)("div",{className:"message",children:[ca||ht?(0,L.jsx)("img",{src:ca||ht,alt:Z.speaker}):(0,L.jsx)(zt,{}),(0,L.jsxs)("div",{children:[We&&(0,L.jsxs)("div",{className:"record",children:[(0,L.jsxs)("button",{onClick:()=>Dc(We),children:[(0,L.jsx)(lu,{size:17}),"\u64AD\u653E\u8BED\u97F3"]}),(0,L.jsx)("button",{onClick:()=>{let ie=new Set(ti);ie.delete(Re)||ie.add(Re),qL(ie)},children:ti.has(Re)?"\u663E\u793A\u6587\u5B57":"\u6536\u8D77\u6587\u5B57"})]}),(!We||!ti.has(Re))&&(0,L.jsxs)("div",{className:"bubble",children:[Z.text,Z.action&&(0,L.jsx)("em",{children:Z.action})]})]})]},Re)}),Mc([S])]},S.sequence)}return(0,L.jsxs)("main",{ref:r,className:R?"chat":"reader",style:{"--image":ht?"url("+ht+")":"none"},children:[(0,L.jsx)("style",{children:xL}),(0,L.jsx)("audio",{ref:Jn,src:Aa,onPlaying:()=>Ft(!1),onEnded:()=>{Ft(!1),su(Aa||"")},onError:()=>{Aa&&(su(Aa),Se("\u8BED\u97F3\u89E3\u7801\u5931\u8D25\uFF0C\u53EF\u7EE7\u7EED\u9605\u8BFB"))}}),(0,L.jsx)(mc,{image:ht,idle:Qr,intro:Nt||Be,playing:Te,paused:E,location:gt,imageFailed:S=>Kr(k=>k.includes(S)?k:[...k,S]),muted:Qn,back:Kn,stop:EL,fail:Se}),(0,L.jsxs)("div",{className:Te?"stage cinema":"stage",inert:!Te&&!!I,children:[(0,L.jsxs)("header",{children:[(0,L.jsx)("button",{"aria-label":Te?"\u8FD4\u56DE\u5267\u60C5":"\u9000\u51FA\u5267\u60C5",onClick:Te?()=>Kn.current?.():l,children:(0,L.jsx)(go,{})}),(0,L.jsx)("button",{className:"scene-name","aria-haspopup":"dialog",disabled:Te||!Bl?.openings?.length||Ka,onClick:()=>q("\u9009\u62E9\u5F00\u573A"),children:gt||e.selected?.title||li}),(0,L.jsx)("div",{className:"space"}),Te?(0,L.jsxs)(L.Fragment,{children:[(0,L.jsx)("button",{"aria-label":Qn?"\u5F00\u542F\u89C6\u9891\u58F0\u97F3":"\u89C6\u9891\u9759\u97F3",onClick:()=>kL(!Qn),children:Qn?(0,L.jsx)(vo,{}):(0,L.jsx)(Lo,{})}),(0,L.jsx)("button",{onClick:()=>Kn.current?.(),children:"\u8DF3\u8FC7"})]}):(0,L.jsxs)(L.Fragment,{children:[(0,L.jsx)("button",{"aria-label":wa?"\u5173\u95ED\u89D2\u8272\u8BED\u97F3":"\u5F00\u542F\u89D2\u8272\u8BED\u97F3",onClick:()=>{Tc(),Wn(""),Sc(!wa),su(""),Ft(!1)},children:wa?(0,L.jsx)(Lo,{}):(0,L.jsx)(vo,{})}),(0,L.jsx)("button",{"aria-label":"\u6545\u4E8B\u8BBE\u7F6E",onClick:()=>q("\u6545\u4E8B"),children:(0,L.jsx)(Fn,{})})]})]}),R?(0,L.jsxs)("div",{className:"chatBottom",children:[Bc,(0,L.jsxs)("section",{className:"log",ref:ef,children:[i.map(S=>Oc(S)),Ka&&Oc({sequence:-1,choice:B,turn:{blocks:b}},!0),Ka&&!_a&&(0,L.jsx)("div",{className:"sending",children:"\u6B63\u5728\u56DE\u590D..."})]}),Rc]}):(0,L.jsxs)(L.Fragment,{children:[(0,L.jsx)("button",{className:"advance","aria-label":"\u7EE7\u7EED\u9605\u8BFB",onClick:ai}),(0,L.jsxs)("div",{className:"bottom"+(tf?" narrator":""),children:[Aa&&(BL||$r===Aa)&&(0,L.jsx)("button",{className:"replay",onClick:()=>Dc(Aa),children:"\u64AD\u653E\u6B64\u6BB5"}),Bc,(0,L.jsx)("section",{className:tf?"line":"line box",children:_a?(0,L.jsxs)(L.Fragment,{children:[!tf&&(0,L.jsx)("b",{children:_a.speaker}),(0,L.jsx)("button",{className:"text",onClick:ai,children:tf?(0,L.jsx)("em",{className:"aside-text",children:_a.text}):(0,L.jsxs)(L.Fragment,{children:[_a.text,_a.action&&(0,L.jsx)("em",{children:_a.action})]})},m+":"+d),(0,L.jsxs)("nav",{children:[(0,L.jsx)("button",{"aria-label":"\u4E0A\u4E00\u6BB5",disabled:!d,onClick:()=>Io(d-1),children:(0,L.jsx)(go,{size:17})}),(0,L.jsxs)("button",{"aria-label":"\u4E0B\u4E00\u6BB5",disabled:ei&&(Ka||!!v.camp),onClick:ai,children:[ei&&!Ka&&!v.camp&&"\u56DE\u5E94",(0,L.jsx)(Rn,{size:17,strokeWidth:1.5})]})]})]}):(0,L.jsx)("div",{className:"sending",role:"status",children:"\u6B63\u5728\u56DE\u590D..."})})]})]})]}),Zn&&Ml&&(0,L.jsx)(cc,{notice:Ml,title:jn.items.find(S=>S.id===Ml.achievement)?.name||Ml.title,dismiss:Na,open:()=>{Ml.video?wo(Ml.video):(Na(null),kl(!1),q("\u5267\u60C5\u8FDB\u5EA6"))}}),!R&&(0,L.jsxs)("aside",{hidden:I!=="\u56DE\u5E94"||Te,children:[(0,L.jsx)("button",{className:"scrim","aria-label":"\u5173\u95ED\u56DE\u590D",onClick:pu}),Rc]}),I&&I!=="\u56DE\u5E94"&&(0,L.jsxs)("aside",{inert:Te,className:Te?"sheet-paused":void 0,children:[(0,L.jsx)("button",{className:"scrim","aria-label":"\u5173\u95ED\u5F39\u5C42",disabled:n,onClick:pu}),(0,L.jsxs)("section",{className:"sheet",role:"dialog","aria-label":I,children:[I!=="\u6545\u4E8B"&&(0,L.jsxs)("h2",{children:[I,(0,L.jsx)("button",{"aria-label":"\u5173\u95ED",disabled:n,onClick:pu,children:(0,L.jsx)(nu,{})})]}),I==="\u6545\u4E8B"&&(0,L.jsxs)(L.Fragment,{children:[(0,L.jsx)("div",{className:"tabs",children:["\u6C89\u6D78\u6A21\u5F0F","\u6D88\u606F\u6A21\u5F0F"].map((S,k)=>(0,L.jsx)("button",{"aria-pressed":R===!!k,onClick:()=>{sessionStorage.setItem("aita.mode",k?"record":"read"),Wn(""),re(!!k),pu()},children:S},S))}),ic()&&(0,L.jsx)("button",{className:"toggle",onClick:()=>{cL(),pu()},children:"\u8FDB\u5165\u5168\u5C4F"}),Be&&(0,L.jsxs)("button",{className:"toggle",onClick:()=>wo(Be),children:["\u91CD\u64AD\u5F00\u573A",(0,L.jsx)(Za,{})]}),(0,L.jsxs)("button",{className:"toggle",onClick:()=>q("\u5267\u60C5\u56DE\u987E"),children:["\u5267\u60C5\u56DE\u987E",(0,L.jsx)(Ua,{})]}),(0,L.jsxs)("button",{className:"toggle",onClick:()=>{kl(!1),Na(null),q("\u5267\u60C5\u8FDB\u5EA6")},children:["\u5267\u60C5\u8FDB\u5EA6",(0,L.jsx)(dc,{})]}),Bl?.openings?.length&&(0,L.jsx)("button",{disabled:Ka,className:"toggle",onClick:()=>q("\u9009\u62E9\u5F00\u573A"),children:"\u5207\u6362\u5F00\u573A"})]}),I==="\u9009\u62E9\u5F00\u573A"&&Bl&&(0,L.jsxs)(L.Fragment,{children:[(0,L.jsx)("div",{className:"covers",children:Bl.openings.map(S=>(0,L.jsxs)("button",{disabled:n,onClick:()=>u?.(S,Bl),style:{backgroundImage:"linear-gradient(transparent,#10131aee),url("+(yo(Bl,S)||ca)+")"},children:[S.title,(0,L.jsx)("small",{children:S.detail})]},S.id))}),n&&(0,L.jsx)("p",{children:"\u6B63\u5728\u8FDB\u5165..."}),f&&(0,L.jsx)("p",{role:"alert",children:f})]}),I==="\u5267\u60C5\u56DE\u987E"&&(0,L.jsx)("div",{className:"history",children:i.map(S=>(0,L.jsxs)("div",{children:[S.choice&&(0,L.jsx)(bL,{speaker:"\u4F60",text:S.choice,player:!0}),fu(S.turn.blocks).map(k=>k.speaker&&!k.direction?(0,L.jsx)(bL,{speaker:k.speaker,text:k.text,action:k.action},k.raw):(0,L.jsx)("p",{children:(0,L.jsx)("em",{className:k.direction?void 0:"aside-text",children:k.text})},k.raw))]},S.sequence))}),I==="\u6536\u85CF\u5361\u724C"&&(0,L.jsx)("div",{className:"reward-cards",children:Cc.map(S=>(0,L.jsxs)("figure",{children:[(0,L.jsx)("img",{src:S.url,alt:S.name}),(0,L.jsx)("figcaption",{children:S.name})]},S.url))}),I==="\u5267\u60C5\u8FDB\u5EA6"&&(0,L.jsxs)("div",{className:"path-body",children:[(0,L.jsxs)("div",{className:"path-character",children:[(0,L.jsx)("h3",{children:li}),(0,L.jsx)("p",{children:af?.public_bio||o?.public_bio||af?.subtitle})]}),(0,L.jsx)(sc,{history:i,character:Yn,state:jn,play:wo}),Mc(i)]})]})]}),Je&&(0,L.jsx)("output",{role:"alert",onClick:()=>Se(""),children:Je}),v.camp&&!I&&!Te&&(0,L.jsx)("output",{children:"\u5B88\u591C\u79C1\u8BED\u8BF7\u5728 aita App \u4E2D\u7EE7\u7EED"})]})}var xc=Y(pa());var W=Y(xe());function Jy({src:e,alt:a="",onError:t}){let[l,u]=(0,xc.useState)("");return!e||l===e?null:(0,W.jsx)("span",{className:"framed-art",style:{backgroundImage:"url("+e+")"},children:(0,W.jsx)("img",{alt:a,src:e,loading:"lazy",onError:()=>{u(e),t?.()}})})}function Lc({work:e,cover:a,actor:t,select:l,choose:u}){let[o,n]=(0,xc.useState)(""),f=e.summary;return(0,W.jsxs)(W.Fragment,{children:[(0,W.jsxs)("section",{className:"work-head",children:[a&&(0,W.jsx)("img",{className:"work-cover",alt:e.title+" \u5C01\u9762",src:a}),(0,W.jsx)("h1",{children:e.title}),(0,W.jsxs)("div",{className:"work-count",children:[(0,W.jsx)(xo,{size:15}),e.cast.length," \u4F4D\u89D2\u8272 ",(0,W.jsx)(Ua,{size:15}),e.count," \u4E2A\u5F00\u573A"]})]}),f&&(0,W.jsxs)("section",{className:"work-intro",children:[(0,W.jsx)("h2",{children:"\u6545\u4E8B\u7B80\u4ECB"}),(0,W.jsx)("p",{children:f})]}),(0,W.jsx)("h3",{id:"companions",children:"\u540C\u884C\u89D2\u8272"}),(0,W.jsx)("section",{className:"cast profiles",children:e.cast.map(r=>{let i=o===r.id,p=r.openings[0],h=r.public_bio?.trim(),s=r.subtitle?.trim()||h,c=h!==s?h:void 0;return(0,W.jsxs)("button",{"aria-expanded":s?i:void 0,"aria-pressed":r.id===t.id,onClick:()=>{l(r),n(i?"":r.id)},children:[(0,W.jsx)(Jy,{src:ua(r.banner_path)||ua(r.portrait_path)||ua(p?.image_path)}),(0,W.jsxs)("span",{className:"profile-copy",children:[(0,W.jsxs)("strong",{children:[r.name,r.id===t.id&&(0,W.jsx)(Bn,{size:16})]}),s&&(0,W.jsx)("span",{children:s}),s&&(0,W.jsx)(uu,{size:18})]}),i&&c&&(0,W.jsx)("span",{className:"profile-more",children:c})]},r.id)})}),(0,W.jsxs)("div",{className:"dock work-actions",children:[(0,W.jsx)("button",{"aria-label":"\u67E5\u770B\u540C\u884C\u89D2\u8272",onClick:()=>document.getElementById("companions")?.scrollIntoView({block:"start"}),children:(0,W.jsx)(xo,{size:21})}),(0,W.jsxs)("button",{className:"primary",onClick:u,children:["\u4E0E",t.name,"\u5F00\u59CB ",(0,W.jsx)(vl,{size:18})]})]})]})}var IL=`/* Shared by the full app and the standalone story reader. */
:root {
  --aita-ink: #343139;
  --aita-paper: #F8F6F2;
  --aita-coral: #E77E76;
  --aita-on-coral: #281E23;
  --aita-coral-soft: #F0A39C;
  --aita-ink-glass: rgb(52 49 57 / 65%);
  --aita-paper-muted: rgb(248 246 242 / 65%);
  --aita-coral-surface: color-mix(in srgb, var(--aita-coral) 15%, var(--aita-ink));
  --aita-coral-text: color-mix(in srgb, var(--aita-coral) 80%, var(--aita-paper));
}


:root {
  color-scheme: dark;
  /* Zeta web scale, in CSS pixels. See docs/aita-zeta-layout.md. */
  --gutter: 16px;
  --gap: 8px;
  --radius-card: 12px;
  --radius-panel: 24px;
  --blur-card: blur(48px);
  --card-tint: #f4f4f50d;
  --card-scrim: #18181bd9;
  --blur-media: blur(20px);
  --cast-fade: linear-gradient(
    180deg,
    black 50%,
    rgba(0, 0, 0, 0.3) 75%,
    transparent 100%
  );
  --reader-top: linear-gradient(
    rgba(0, 0, 0, 0.8),
    rgba(0, 0, 0, 0.4) 50%,
    transparent
  );
  --reader-bottom: linear-gradient(
    transparent,
    rgba(0, 0, 0, 0.5) 50%,
    rgba(0, 0, 0, 0.7)
  );
  --reader-depth: 268px;
  --font-ui:
    'Pretendard Variable', Pretendard, 'Noto Sans SC Variable', system-ui,
    'PingFang SC', 'Microsoft Yahei', sans-serif;
  --safe: env(safe-area-inset-bottom, 0px);
  --top: env(safe-area-inset-top, 0px);
  font: 400 15px/22px var(--font-ui);
  color: #f5f5f6;
  background: #131417;
}
* {
  box-sizing: border-box;
}
button,
input {
  color: inherit;
  background: none;
  border: 0;
  padding: 0;
  font: inherit;
}
button {
  cursor: pointer;
  transition:
    color 0.15s,
    background 0.15s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
}
button:disabled {
  opacity: 0.4;
  cursor: default;
}
button:active {
  opacity: 0.7;
}
button:focus-visible {
  outline: 2px solid var(--aita-coral);
}
main,
nav,
.dock {
  width: min(100%, 680px);
  margin: auto;
  padding: 0 var(--gutter);
}
main {
  padding-top: calc(var(--top) + 11px);
  padding-bottom: calc(110px + var(--safe));
}
header,
.step,
.tabs,
.sheet .cast,
.tools,
.skip,
nav,
footer form {
  display: flex;
  align-items: center;
}
header {
  height: 48px;
  gap: 16px;
  font-weight: 600;
  font-size: 20px;
  line-height: 28px;
  letter-spacing: -0.24px;
}
header button {
  min-height: 42px;
  color: #85858b;
}
header .chosen,
header button:has(svg) {
  color: white;
}
.end {
  margin-left: auto;
}
.tabs,
.sheet .cast {
  gap: 5px;
  margin: 13px 0 17px;
}
.tabs button,
.sheet .cast button {
  font-weight: 500;
  color: #a8a9ac;
  border-radius: 22px;
  padding: 7px 11px;
  font-size: 14px;
}
.tabs {
  gap: 4px;
  margin: 6px 0 12px;
}
.tabs button {
  min-height: 34px;
  font-weight: 400;
  line-height: 20px;
  padding: 6px 12px;
}
.tabs button[aria-pressed='true'],
.sheet .cast button[aria-pressed='true'] {
  color: var(--aita-on-coral);
  background: var(--aita-coral);
}
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--gutter) var(--gap);
}
/* Keep the two-column phone layout until three 148px cards fit. */
@media (min-width: 492px) {
  .grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
.poster {
  position: relative;
  aspect-ratio: 176 / 268;
  min-width: 0;
  overflow: hidden;
  border-radius: var(--radius-card);
  background: #212225;
  text-align: left;
  align-items: stretch;
}
.poster img,
.poster div,
.poster small {
  position: absolute;
}
.poster img {
  width: 100%;
  height: 82%;
  object-fit: cover;
  object-position: center bottom;
}
.poster div {
  inset: auto 0 0;
  padding: 19% 12px 14px;
  background: linear-gradient(transparent, #212225 43%);
}
.poster small {
  display: flex;
  align-items: center;
  gap: 4px;
  background: #171820ba;
  padding: 4px 7px;
  border-radius: 7px;
  top: 7px;
  left: 7px;
  color: #fff;
  font-size: 12px;
}
.poster b {
  display: block;
  font-size: 15px;
  line-height: 22px;
  font-weight: 600;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.poster p,
.opening p {
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  font-size: 12px;
  line-height: 16px;
  height: 32px;
  margin: 4px 0 0;
}
nav,
.dock {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #131417fa;
  padding-top: 8px;
  padding-bottom: calc(10px + var(--safe));
  justify-content: space-around;
  border-top: 1px solid #ffffff10;
}
nav button {
  color: #84858e;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  line-height: 16px;
  min-width: 56px;
}
nav button[aria-pressed='true'],
strong,
small {
  color: var(--aita-coral-text);
}
p {
  line-height: 22px;
  color: #d2d3d8;
}
h1 {
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
  margin: 22px 0 6px;
}
h3 {
  font-size: 18px;
  font-weight: 600;
  line-height: 26px;
  margin: 18px 0 10px;
}
.sheet .cast {
  flex-wrap: wrap;
}
.sheet .cast button {
  background: #26272c;
  padding: 10px 16px;
}
.primary {
  width: 100%;
  border-radius: 16px;
  height: 44px;
  background: var(--aita-coral);
  color: var(--aita-on-coral);
  font-weight: 600;
  font-size: 16px;
}
input[type='search'] {
  height: 40px;
  padding: 8px 12px;
  border: 1px solid #ffffff14;
  border-radius: 8px;
  font: 400 15px/22px var(--font-ui);
}
@supports (-webkit-touch-callout: none) {
  input[type='search'] {
    font-size: 16px;
  }
}
.item {
  width: 100%;
  justify-content: flex-start;
  text-align: left;
  padding: 16px 0;
  border-bottom: 1px solid #ffffff14;
  gap: 12px;
  font-weight: 600;
}
.item span {
  overflow-wrap: anywhere;
  min-width: 0;
}
.item small,
.opening small {
  display: block;
  margin-top: 4px;
  font: 400 13px/18px var(--font-ui);
}
.item img {
  width: 64px;
  aspect-ratio: 3/4;
  object-fit: cover;
  border-radius: 8px;
}
.item svg:last-child {
  margin-left: auto;
  flex-shrink: 0;
}
main.opening-page {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  height: var(--tg-height, 100dvh);
  max-width: 560px;
  overflow: hidden;
  padding: var(--top) 0 var(--safe);
}
.opening-page header {
  position: relative;
  justify-content: center;
  min-height: 48px;
  margin-top: 12px;
}
.opening-page header button {
  position: absolute;
  left: 8px;
  width: 40px;
}
.opening-deck {
  display: flex;
  flex: 1;
  min-height: 0;
  flex-direction: column;
}
.opening-back {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: center top/cover;
}
.opening-back::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(#070b12a6, #10141770 32%, #080b10ed);
}
.opening-pages {
  display: flex;
  justify-content: center;
  height: 38px;
  flex: none;
  margin-bottom: clamp(4px, 4dvh, 36px);
}
.opening-pages button {
  width: 16px;
}
.opening-pages button::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #ffffff55;
}
.opening-pages button[aria-pressed='true']::before {
  background: var(--aita-coral);
}
.opening-list {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  gap: 16px;
  padding: 0 32px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
}
.opening-list::-webkit-scrollbar {
  display: none;
}
.opening {
  flex: 0 0 100%;
  min-width: 0;
  scroll-snap-align: center;
  scroll-snap-stop: always;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  border: 1px solid #ffffff29;
  border-radius: var(--radius-panel);
  background: linear-gradient(var(--card-tint), #101218eb);
  overflow: hidden;
  text-align: left;
}
.opening img {
  width: 100%;
  min-height: 0;
  flex: 1;
  object-fit: cover;
  object-position: center top;
  mask-image: linear-gradient(transparent, #000 9%, #000 85%, #0006);
}
.opening-copy {
  display: block;
  flex: none;
  padding: 24px 24px 8px;
  width: 100%;
  overflow-wrap: anywhere;
}
.opening-copy b {
  font: 600 24px/32px var(--font-ui);
  letter-spacing: -0.02em;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.opening-copy small,
.opening-copy p,
.opening-copy span {
  font: 400 14px/20px var(--font-ui);
  color: #f4f4f5cc;
  margin-top: 6px;
  height: auto;
}
.opening-copy span {
  display: block;
  color: var(--aita-coral-text);
  font-size: 13px;
}
.opening-copy span:empty {
  display: none;
}
.start-opening.primary {
  margin: clamp(12px, 3.6dvh, 34px) 16px 16px;
  width: auto;
  flex: none;
  gap: 8px;
  border-radius: 8px;
  font-size: 15px;
}
@media (max-height: 700px) {
  .opening-page header {
    margin-top: 0;
  }
  .opening-pages {
    height: 24px;
    margin-bottom: 6px;
  }
  .opening-copy {
    padding: 12px 16px 4px;
  }
  .opening-copy b {
    font-size: 20px;
    line-height: 28px;
  }
  .start-opening.primary {
    margin-block: 12px;
  }
}
@media (max-height: 500px) {
  .opening {
    flex-direction: row;
  }
  .opening-copy {
    width: 60%;
    overflow: auto;
  }
  .opening img {
    height: 100%;
  }
}
input {
  width: 100%;
  padding: 14px;
  border-radius: var(--radius-card);
  background: #27282e;
  margin: 10px 0;
  font-size: 16px;
  outline-color: var(--aita-coral);
}
[role='alert'] {
  display: flex;
  gap: 12px;
  padding: 15px;
  background: #4b302e;
  border-radius: var(--radius-card);
  margin: 8px 0;
}
main > [role='alert'] {
  position: fixed;
  bottom: 90px;
  left: 50%;
  transform: translateX(-50%);
  width: min(90%, 480px);
  justify-content: center;
}
.loading {
  margin: 12vh auto;
  width: 24px;
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.viewer,
.shade {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: #11151c;
}
.scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
}
article {
  position: relative;
  margin: auto;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: linear-gradient(150deg, #293c45, #10141b);
}
article > header,
.skip {
  position: relative;
  padding: var(--top) 14px 0;
  height: calc(56px + var(--top));
  font-size: 15px;
  background: var(--reader-top);
  flex-shrink: 0;
}
article > header button,
.skip button,
.step button {
  min-width: 40px;
  min-height: 40px;
}
.skip {
  justify-content: end;
}
footer {
  padding: 0 8px var(--safe);
  position: relative;
  background: linear-gradient(transparent, #080b12db);
  max-height: calc(100% - 56px - var(--top));
  overflow: auto;
}
.tools {
  justify-content: end;
  gap: 6px;
  margin: 8px 0;
}
.tools button,
.skip button {
  background: #141721ca;
  width: 36px;
  height: 36px;
  border-radius: 50%;
}
.tools svg {
  width: 17px;
}
.line {
  position: relative;
  padding: 24px 24px 12px;
  min-height: 0;
  border-radius: var(--radius-panel);
}
.talk {
  background: var(--card-scrim);
}
:is(
  .profiles button,
  .opening,
  .talk,
  .options,
  .sheet,
  .log,
  .work-intro,
  footer form
) {
  -webkit-backdrop-filter: var(--blur-card);
  backdrop-filter: var(--blur-card);
}
.body {
  display: flex;
  appearance: none;
  text-align: left;
  width: 100%;
  white-space: pre-line;
  overflow-wrap: anywhere;
  font: 600 16px/28px var(--font-ui);
  align-items: flex-start;
  justify-content: flex-start;
  text-shadow: 0 1px 5px #0008;
  max-height: 40dvh;
  min-height: min(140px, 40dvh);
  overflow: auto;
  align-content: start;
}
.step {
  justify-content: space-between;
  color: var(--aita-coral-text);
}
.talk .body {
  font-weight: 400;
}
.step small {
  color: #fff9;
  font-size: 12px;
  line-height: 16px;
}
.shade {
  z-index: 4;
  display: flex;
  align-items: end;
  background: rgba(16, 16, 19, 0.3);
  -webkit-backdrop-filter: var(--blur-card);
  backdrop-filter: var(--blur-card);
  position: absolute;
}
.sheet {
  background: var(--card-scrim);
  width: 100%;
  padding: 16px 20px calc(24px + var(--safe));
  border-radius: 24px 24px 0 0;
}
.log {
  position: relative;
  min-height: 0;
  max-height: 65dvh;
  overflow: auto;
  padding: 14px;
  background: var(--card-scrim);
  border-radius: 18px;
  margin: 4px 12px;
}
.log p {
  padding: 10px 14px;
  margin: 9px 0;
  background: #ffffff0c;
  border-radius: var(--radius-card);
}
.log .mine {
  background: var(--aita-coral-surface);
  margin-left: 15%;
}
@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
}
footer:has(form) {
  flex-shrink: 0;
  padding: 0 5px max(6px, var(--safe));
}
footer:has(form) .body {
  min-height: 0;
  max-height: min(16dvh, 112px);
}
.options {
  border-radius: 19px;
  background: #191e25df;
  padding: 2px 14px 14px;
  color: #f2f5fa;
}
.reply-heading {
  display: flex;
  gap: 6px;
  align-items: center;
  font: 600 13px/18px var(--font-ui);
  letter-spacing: 0.5px;
}
.reply-heading svg,
.reply-heading button {
  color: var(--aita-coral-text);
}
.reply-heading button {
  margin-left: auto;
  min-height: 44px;
  padding: 0 6px;
}
.reply-list {
  overflow: auto;
  overscroll-behavior: contain;
  max-height: min(34dvh, 250px);
}
.option {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 6px 4px;
  font: 400 15px/19px var(--font-ui);
}
.option button:first-child {
  display: block;
  flex: 1;
  text-align: left;
  overflow-wrap: anywhere;
}
.intent::before {
  content: '';
  position: absolute;
  inset: -6px 0;
}
.intent {
  position: relative;
  order: -1;
  width: 56px;
  min-height: 20px;
  padding: 2px;
  border-radius: 6px;
  color: var(--aita-coral-text);
  background: color-mix(in srgb, currentColor 13%, transparent);
  font: 600 11px/16px var(--font-ui);
  overflow-wrap: anywhere;
}
.option:nth-child(2) .intent {
  color: #a4c8ff;
}
.option:nth-child(3) .intent {
  color: #ffc587;
}
.option:nth-child(4) .intent {
  color: #debaff;
}
footer form {
  position: sticky;
  bottom: 0;
  margin-top: 14px;
  height: 49px;
  background: #14181dec;
  border: 1px solid #899dbb42;
  border-radius: 99px;
  padding: 0 3px;
}
footer form input {
  flex: 1;
  min-width: 0;
  margin: 0;
  background: none;
  padding: 0 8px;
  height: 44px;
  font-size: 16px;
}
footer form button {
  width: 44px;
  height: 44px;
  flex: none;
}
footer form button:first-child svg {
  border: 2px solid currentColor;
  border-radius: 50%;
  width: 28px;
  height: 28px;
  padding: 3px;
}
footer form [aria-pressed='true'],
footer form [type='submit'] {
  color: var(--aita-coral-text);
}
.login {
  padding-top: calc(var(--top) + 15vh);
  max-width: 420px;
}
.login h1 {
  color: var(--aita-coral-text);
  font-size: 24px;
  line-height: 32px;
}
.chrome {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  min-height: 0;
  pointer-events: none;
}
.chrome > * {
  pointer-events: auto;
}
.chrome > header {
  position: relative;
  flex-shrink: 0;
  padding: var(--top) 8px 0;
  height: calc(48px + var(--top));
  gap: 4px;
  font-size: 14px;
  line-height: 20px;
  background: var(--reader-top);
}
.chrome > header button {
  min-width: 38px;
  min-height: 40px;
}
.chrome footer,
.chrome .log {
  width: min(100%, max(440px, 60dvh));
  align-self: center;
  transition:
    transform 0.2s ease,
    opacity 0.2s;
}
.cinema .chrome footer,
.cinema .chrome .log {
  transform: translateY(100vh);
  opacity: 0;
}
.cinema .chrome > header,
.cinema .shade {
  visibility: hidden;
}
.skip {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 3;
}
.retryVideo {
  position: absolute;
  top: calc(var(--top) + 60px);
  right: 16px;
  padding: 8px;
  background: #121920d9;
  border-radius: var(--radius-card);
}
.play-voice {
  margin: 8px 16px;
  color: var(--aita-coral-text);
}
.progress {
  margin: 18px 0;
  line-height: 1.6;
}
.progress small,
.progress summary {
  color: var(--aita-coral-text);
}
.progress video,
.progress img,
.progress audio {
  max-width: 100%;
}
.progress section {
  padding: 12px 0;
  border-top: 1px solid #ffffff22;
}
.sheet {
  max-height: 85dvh;
  overflow: auto;
}
.viewer {
  max-height: var(--tg-height, none);
}
nav,
.dock {
  bottom: max(0px, calc(100dvh - var(--tg-height, 100dvh)));
}

/* Detail and identity screens share the same portrait-safe frame. */
.work-page {
  max-width: 504px;
  background: radial-gradient(
    ellipse 110% 540px at 50% 0,
    var(--aita-coral-surface),
    transparent
  );
  padding-top: var(--top);
}
.work-page header {
  font-size: 24px;
  letter-spacing: -1px;
  font-weight: 750;
}
.work-page header button {
  width: 40px;
  margin-left: -8px;
}
.work-head {
  text-align: center;
  margin: 16px 0 40px;
}
.work-cover {
  display: block;
  width: min(100%, clamp(224px, 100% - 96px, 360px));
  aspect-ratio: 3/4;
  object-fit: cover;
  margin: auto;
  border-radius: 8px;
  border: 1px solid #ffffff20;
}
.work-head h1 {
  font-size: 24px;
  line-height: 32px;
  margin: 24px 0 8px;
  letter-spacing: -0.02em;
}
.work-count {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #c4c7ca;
  font-size: 13px;
  line-height: 18px;
}
.work-count svg:last-of-type {
  margin-left: 10px;
}
.work-intro {
  background: var(--card-tint);
  padding: 16px;
  border-radius: var(--radius-card);
}
.work-intro h2 {
  font-size: 18px;
  line-height: 26px;
  margin: 0;
  font-weight: 600;
}
.work-intro p {
  font-size: 15px;
  line-height: 22px;
  margin: 8px 0 0;
  color: #c5c6cb;
}
.work-page h3 {
  color: #a4a5ae;
  font: 600 14px/20px var(--font-ui);
  margin: 24px 0 8px;
  scroll-margin-top: calc(var(--top) + 16px);
}
.profiles {
  display: grid;
  gap: var(--gap);
  grid-template-columns: minmax(0, 1fr);
}
.profiles button {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0;
  overflow: hidden;
  border-radius: var(--radius-card);
  text-align: left;
  background: var(--card-tint);
}
.profiles button[aria-pressed='true'] {
  box-shadow: inset 0 0 0 1px var(--aita-coral);
}
.framed-art {
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
  isolation: isolate;
  width: 100%;
  background-position: center 25%;
  background-size: cover;
}
.framed-art::before {
  content: '';
  position: absolute;
  inset: 0;
  background: #1314174d;
  backdrop-filter: var(--blur-media);
  -webkit-backdrop-filter: var(--blur-media);
}
.framed-art img {
  position: absolute;
  height: 100%;
  width: auto;
  aspect-ratio: 4/5;
  object-fit: cover;
  object-position: center top;
  mask-image: linear-gradient(90deg, transparent, #000 16% 84%, transparent);
}
.profiles .framed-art {
  grid-area: 1/1;
  height: 280px;
}
.profile-copy {
  grid-area: 1/1;
  align-self: end;
  position: relative;
  display: grid;
  gap: 2px;
  padding: 16px 44px 16px 16px;
  min-width: 0;
}
.framed-art + .profile-copy {
  background: transparent;
  padding-top: 56px;
}
.profile-copy strong {
  display: flex;
  gap: 6px;
  align-items: center;
  color: #fff;
  font-size: 16px;
  line-height: 24px;
  font-weight: 600;
}
.profile-copy strong svg {
  color: var(--aita-coral-text);
}
.profile-copy > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #d2d3d8;
  font-size: 14px;
  line-height: 20px;
}
.profile-copy > svg {
  position: absolute;
  right: 16px;
  bottom: 30px;
}
[aria-expanded='true'] .profile-copy > svg {
  transform: rotate(180deg);
}
[aria-expanded='true'] .profile-copy > span,
.profile-more {
  white-space: pre-line;
  overflow-wrap: anywhere;
}
.profile-more {
  margin: 0 16px;
  padding: 16px 0;
  border-top: 1px solid #ffffff14;
  color: #d2d3d8;
  font-size: 15px;
  line-height: 22px;
}
.work-actions {
  display: flex;
  max-width: 504px;
  padding: 12px 12px calc(12px + var(--safe));
  gap: var(--gap);
  background: linear-gradient(transparent, #131417 20%);
  border: 0;
}
.work-actions button {
  height: 44px;
  border-radius: 8px;
  font-size: 15px;
}
.work-actions button:first-child {
  background: #2c2e35;
  flex: 0 0 44px;
}
.chrome .place {
  margin-left: auto;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
  font-weight: 500;
}
.chrome header .end {
  margin: 0;
}
.chrome header svg {
  width: 20px;
  height: 20px;
}
.tools button {
  width: 32px;
  height: 32px;
}
.step svg {
  width: 18px;
}
.viewer {
  container-type: size;
}
@container (max-height: 740px) {
  .body {
    min-height: min(112px, 32dvh);
  }
  .line {
    min-height: 0;
    padding: 18px 18px 4px;
  }
  .tools {
    margin: 6px 0;
  }
}
/* Extend the dialogue surface to the edge. Only controls need safe insets. */
.chrome
  footer:has(.line):not(:has(.options, form, .reply-recovery, .camp-note)) {
  padding-bottom: 0;
}
.chrome footer:not(:has(.options, form, .reply-recovery, .camp-note)) .line {
  padding-bottom: max(12px, var(--safe));
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
}
.chrome footer:has(.options, form, .reply-recovery) .line {
  margin-bottom: 8px;
}
.chrome footer:has(.line) .voice-note,
.chrome footer:has(.line) .play-voice {
  position: absolute;
  top: 0;
  left: 0;
}
.chrome footer:has(.line) .voice-note {
  margin: 16px;
  font-size: 12px;
  max-width: calc(100% - 190px);
}
.reply-recovery {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  font-size: 13px;
}
.reply-recovery button {
  color: var(--aita-coral-text);
  min-height: 44px;
}
.account-name {
  margin: 20px 0;
}
.account-name div {
  display: flex;
  align-items: center;
  gap: 10px;
}
.account-name input {
  min-width: 0;
  padding: 12px;
}
.account-name button {
  flex: none;
  height: 44px;
  padding: 0 18px;
  border-radius: var(--radius-card);
  background: var(--aita-coral);
  color: var(--aita-on-coral);
  font-weight: 600;
}
.account-name small {
  font-size: 13px;
  color: #b7bfc9;
}

.viewer[data-portrait='true'] img.scene {
  object-position: right top;
}

.framed-art {
  -webkit-mask-image: var(--cast-fade);
  mask-image: var(--cast-fade);
}
.chrome footer:has(.line) {
  background: transparent;
}
/* Anchor to the stage, independent of footer scrolling or reply count. */
article:not(.cinema) .chrome:has(.narration)::before {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: var(--reader-depth);
  pointer-events: none;
  background: var(--reader-bottom);
}
/* aita frosted pass, separate from the measured black scrim. */
article:not(.cinema) .chrome:has(.narration)::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: var(--reader-depth);
  pointer-events: none;
  -webkit-backdrop-filter: var(--blur-media);
  backdrop-filter: var(--blur-media);
  -webkit-mask-image: var(--reader-bottom);
  mask-image: var(--reader-bottom);
}
.chrome:has(.narration) footer {
  z-index: 1;
}
.direction .body {
  text-align: center;
  justify-content: center;
  color: rgba(244, 244, 245, 0.75);
  font-style: italic;
  text-shadow: none;
}
.narration .step {
  margin-inline: -12px;
}
.narration .step small {
  opacity: 0;
}
.narration .body {
  padding-right: 6px;
}
@container (min-height:741px) {
  .direction .body {
    min-height: 168px;
    align-items: safe end;
  }
}
.reaction {
  display: block;
  margin-top: 6px;
  font: italic 400 14px/22px var(--font-ui);
  color: rgba(244, 244, 245, 0.75);
  white-space: pre-line;
}
`;var A=Y(xe()),wL=[["\u9996\u9875",Sl],["\u65B0\u6545\u4E8B",Cl],["\u6545\u4E8B",Ua],["\u6211\u7684",Il]],$y=["\u7CBE\u9009","\u7CFB\u5217\u4F5C\u54C1","\u72EC\u7ACB\u6545\u4E8B"];function eC({hero:e,initial:a,busy:t,select:l,begin:u}){let o=(0,ue.useRef)(null),[n,f]=(0,ue.useState)([]),r=e.openings,i=r[a],p=c=>n.includes(c.id)?ua(e.portrait_path):yo(e,c);function h(c){let v=o.current;if(!v)return;let b=v.children[c];v.scrollLeft=b.offsetLeft-(v.clientWidth-b.offsetWidth)/2,l(c)}if((0,ue.useEffect)(()=>{a&&h(a)},[]),!i)return(0,A.jsx)("p",{children:"\u6682\u65E0\u5F00\u573A"});let s=p(i);return(0,A.jsxs)("section",{className:"opening-deck","aria-label":e.name+"\u7684\u5F00\u573A",children:[(0,A.jsx)("div",{className:"opening-back",style:{backgroundImage:s?"url("+s+")":void 0}}),(0,A.jsx)("div",{className:"opening-pages",children:r.length>1&&r.map((c,v)=>(0,A.jsx)("button",{disabled:t,"aria-label":"\u5F00\u573A "+(v+1)+" "+c.title,"aria-pressed":v===a,onClick:()=>h(v)},c.id))}),(0,A.jsx)("div",{className:"opening-list",ref:o,inert:t,onScroll:c=>{let v=c.currentTarget,b=v.children[1]?v.children[1].offsetLeft-v.children[0].offsetLeft:0;b&&!t&&l(Math.max(0,Math.min(r.length-1,Math.round(v.scrollLeft/b))))},children:r.map((c,v)=>{let b=p(c);return(0,A.jsxs)("button",{className:"opening","aria-pressed":v===a,onClick:()=>h(v),children:[(0,A.jsxs)("span",{className:"opening-copy",children:[(0,A.jsx)("b",{children:c.title}),(0,A.jsx)("small",{children:c.detail}),c.preview&&(0,A.jsx)("p",{children:c.preview}),(0,A.jsx)("span",{children:[c.mood,c.affinity!=null?"\u597D\u611F "+c.affinity:"",n.includes(c.id)&&b?"\u89D2\u8272\u56FE":""].filter(Boolean).join(" \xB7 ")})]}),b&&(0,A.jsx)("img",{src:b,alt:"",loading:v===a?"eager":"lazy",onError:()=>f(D=>D.includes(c.id)?D:[...D,c.id])})]},c.id)})}),(0,A.jsxs)("button",{className:"primary start-opening",disabled:t,onClick:()=>u(i),children:["\u8FDB\u5165\u5267\u60C5 ",(0,A.jsx)(vl,{size:18})]})]})}function aC({seed:e}){let[a,t]=(0,ue.useState)(e.story?"\u9605\u8BFB":"\u4F5C\u54C1\u8BE6\u60C5"),[l,u]=(0,ue.useState)(e.works),[o,n]=(0,ue.useState)(e.work),[f,r]=(0,ue.useState)(e.actor),[i,p]=(0,ue.useState)(0),[h,s]=(0,ue.useState)(e.name),[c,v]=(0,ue.useState)(e.story),[b,D]=(0,ue.useState)(""),[m,d]=(0,ue.useState)(!1),[g,x]=(0,ue.useState)(!1),[w,B]=(0,ue.useState)(0),[T,I]=(0,ue.useState)(e.name),[q,E]=(0,ue.useState)(),[P,R]=(0,ue.useState)(""),[re,X]=(0,ue.useState)(!1),[Le,Je]=(0,ue.useState)(""),[Se,Be]=(0,ue.useState)([]);(0,ue.useEffect)(()=>{n(e.work),u(e.works),r(C=>e.work.cast.find(O=>O.id===C?.id)||e.actor)},[e.work]);let mt=q??T,Tl=(0,ue.useRef)(null);async function Qr(){if(gt.current)return;Tl.current?.abort();let C=mt.trim();if(!C||[...C].length>24||/[\p{Cc}\p{Cf}]/u.test(C)){R("\u8BF7\u8F93\u5165 1 \u5230 24 \u5B57\u7684\u7528\u6237\u540D");return}await Nt(async()=>{R("\u6B63\u5728\u4FDD\u5B58\u2026");try{let O=await e.account("/v1/account/profile",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({display_name:C})});if(!O.ok){R(O.status===401?"\u767B\u5F55\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55":O.status===429?"\u64CD\u4F5C\u9891\u7E41\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5":"\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u7528\u6237\u540D\u540E\u91CD\u8BD5");return}let be=await O.json();if(!be.display_name||typeof be.display_name!="string")throw Error();I(be.display_name),E(void 0),R("\u7528\u6237\u540D\u5DF2\u4FDD\u5B58"),ca.current.at(-1)==="\u9009\u62E9\u5F00\u573A"&&(ca.current.pop(),Ha("\u9009\u62E9\u5F00\u573A",!1))}catch{R("\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u540E\u91CD\u8BD5")}})}let ca=(0,ue.useRef)(e.history),gt=(0,ue.useRef)(!1);function Ha(C,O=!0){O&&ca.current.push(a),t(C),Je(""),window.scrollTo(0,0)}function Kr(){v(void 0),ca.current.at(-1)==="\u9009\u62E9\u5F00\u573A"?(ca.current=[],Ha("\u9996\u9875",!1)):(ht(),Nt(async()=>Be((await Ut("list",{scope:"account"})).sessions)))}function ht(){gt.current||(v(void 0),Ha(ca.current.pop()||"\u9996\u9875",!1))}async function Nt(C){if(!gt.current){gt.current=!0,X(!0),Je("");try{await C()}catch(O){Je(O instanceof Error?O.message:"\u8BF7\u6C42\u5931\u8D25")}finally{gt.current=!1,X(!1)}}}function Co(){return Nt(async()=>{let{characters:C}=await Ut("characters",{});u(rc(C))})}(0,ue.useEffect)(()=>{Co();let C=new AbortController;return Tl.current=C,So(C.signal).then(O=>{C.signal.aborted||I(O)}).catch(()=>{}),()=>C.abort()},[]);function _t(C){gt.current||(ca.current=[],Ha(C,!1),C==="\u6545\u4E8B"&&Nt(async()=>Be((await Ut("list",{scope:"account"})).sessions)))}function kl(C){n(C),r(C.cast[0]),Ha("\u4F5C\u54C1\u8BE6\u60C5")}let Te=l.filter(C=>(!w||w===1==C.cast.length>1)&&[C.title,...C.cast.flatMap(O=>[O.name,...O.openings.map(be=>be.title)])].some(O=>O.includes(b.trim())));g&&Te.sort((C,O)=>O.count-C.count);async function So(C){let O=await e.account("/v1/account",{signal:C,cache:"no-store"});if(O.status===401)throw Error("\u8BF7\u5148\u767B\u5F55\u5DF2\u6CE8\u518C\u7684 aita \u8D26\u53F7");if(!O.ok)throw Error("\u7528\u6237\u540D\u8BFB\u53D6\u5931\u8D25\uFF0C\u8BF7\u518D\u70B9\u4E00\u6B21\u5F00\u573A");let{display_name:be}=await O.json();return typeof be=="string"?be.trim():""}async function Ml(C,O=f){O&&await Nt(async()=>{let be=T;if(!be){if(Tl.current?.abort(),be=await So(),!be){R("\u8BF7\u5148\u4FDD\u5B58\u7528\u6237\u540D\uFF0C\u4FDD\u5B58\u540E\u8FD4\u56DE\u9009\u62E9\u5F00\u573A\u3002"),Ha("\u6211\u7684");return}I(be)}let xt=fL(O,C,be),Lt=await Ut("start",xt);if(!Lt.turn?.blocks?.length)throw Error("\u672A\u6536\u5230\u5F00\u573A\uFF0C\u8BF7\u5728\u6545\u4E8B\u4E2D\u786E\u8BA4");let Ye={...Lt,selected:C,character:O,character_id:O.id,history:[{turn:Lt.turn,sequence:Lt.sequence}]};s(xt.player_name),v(Ye),Ha("\u9605\u8BFB",a!=="\u9605\u8BFB"),sessionStorage.setItem("player."+Ye.session,xt.player_name),sessionStorage.setItem("opening."+Ye.session,C.title),sessionStorage.setItem("opening-id."+Ye.session,C.id)})}function Na(C){Nt(async()=>{let O=await Ut("resume",{session:C.session,sync:!0});if(O.session!==C.session)throw Error("\u6545\u4E8B\u5DF2\u5207\u6362\uFF0C\u8BF7\u91CD\u8BD5");O.character_id=C.character_id;let be=l.flatMap(Ye=>Ye.cast).find(Ye=>Ye.id===C.character_id);if(be&&be.release_id===O.release_id&&(O.character??=be),!O.history?.length)throw Error("\u6682\u65E0\u53EF\u9605\u8BFB\u7684\u5185\u5BB9");let xt=O.history.find(Ye=>Ye.sequence===0)?.turn.scene?.[0];xt&&sessionStorage.setItem("opening."+C.session,xt),s(sessionStorage.getItem("player."+C.session)||T);let Lt=O.history[0].turn.opening_id??sessionStorage.getItem("opening-id."+C.session);Lt&&(O.selected=O.character?.openings.find(Ye=>Ye.id===Lt)),v(O),Ha("\u9605\u8BFB")})}(0,ue.useEffect)(()=>{let C=ru()?.BackButton;if(!C||a==="\u9605\u8BFB")return;let O=()=>{ca.current.length?ht():_t("\u9996\u9875")};return a==="\u9996\u9875"?C.hide():C.show(),C.onClick(O),()=>C.offClick(O)},[a]);let Dl=wL.some(([C])=>a===C);return a==="\u9605\u8BFB"&&c?(0,A.jsx)(hc,{story:c,name:h,fresh:e.fresh,exit:Kr,openingsHero:l.flatMap(C=>C.cast).find(C=>C.id===c.character_id),begin:(C,O)=>e.pick(O.id??e.actor.id,C.id),busy:re,openingError:Le},c.session):(0,A.jsxs)("main",{className:a==="\u4F5C\u54C1\u8BE6\u60C5"?"work-page":a==="\u9009\u62E9\u5F00\u573A"?"opening-page":void 0,children:[(0,A.jsx)("style",{children:IL}),a==="\u9996\u9875"?(0,A.jsxs)(A.Fragment,{children:[(0,A.jsxs)("header",{children:[(0,A.jsx)("button",{className:g?"":"chosen",onClick:()=>x(!1),children:"\u9996\u9875"}),(0,A.jsx)("button",{className:g?"chosen":"",onClick:()=>x(!0),children:"\u5F00\u573A\u699C"}),(0,A.jsx)("button",{"aria-label":"\u641C\u7D22",className:"end",onClick:()=>{d(!m),D("")},children:(0,A.jsx)(Nn,{})}),(0,A.jsx)("button",{"aria-label":"\u6700\u8FD1\u6545\u4E8B",onClick:()=>_t("\u6545\u4E8B"),children:(0,A.jsx)(On,{})})]}),m&&(0,A.jsx)("input",{type:"search",autoFocus:!0,placeholder:"\u641C\u7D22\u4F5C\u54C1\u3001\u89D2\u8272\u6216\u5F00\u573A",value:b,onChange:C=>D(C.target.value)}),(0,A.jsx)("section",{className:"tabs",children:$y.map((C,O)=>(0,A.jsx)("button",{"aria-pressed":O===w,onClick:()=>B(O),children:C},C))}),(0,A.jsx)("div",{className:"grid",children:Te.map(C=>(0,A.jsxs)("button",{className:"poster",onClick:()=>kl(C),children:[C.poster&&(0,A.jsx)("img",{src:C.poster,alt:""}),(0,A.jsxs)("small",{children:[(0,A.jsx)(ou,{size:13}),C.count," \u5F00\u573A"]}),(0,A.jsxs)("div",{children:[(0,A.jsx)("b",{children:C.title}),(0,A.jsx)("p",{children:C.summary})]})]},C.id))}),!re&&!Le&&!Te.length&&(0,A.jsx)("p",{children:"\u6CA1\u6709\u5339\u914D\u7684\u4F5C\u54C1"})]}):(0,A.jsxs)("header",{children:[!Dl&&(0,A.jsx)("button",{"aria-label":"\u8FD4\u56DE",disabled:re,onClick:ht,children:(0,A.jsx)(Dn,{})}),a==="\u4F5C\u54C1\u8BE6\u60C5"?"aita":a]}),a==="\u65B0\u6545\u4E8B"&&l.map(C=>(0,A.jsxs)("button",{className:"item",onClick:()=>kl(C),children:[C.poster&&(0,A.jsx)("img",{alt:"",src:C.poster}),(0,A.jsxs)("span",{children:[C.title,(0,A.jsx)("small",{children:C.cast.map(O=>O.name).join(" \xB7 ")})]}),(0,A.jsx)(yl,{})]},C.id)),a==="\u6545\u4E8B"&&(Se.length?Se.map(C=>(0,A.jsxs)("button",{className:"item",disabled:re,onClick:()=>Na(C),children:[(0,A.jsx)(Ua,{}),(0,A.jsxs)("span",{children:[C.character_name," \xB7"," ",C.title||sessionStorage.getItem("opening."+C.session)||"\u521D\u9047",(0,A.jsxs)("small",{children:[sessionStorage.getItem("player."+C.session),new Date(C.updatedAt).toLocaleString()]})]}),(0,A.jsx)(Za,{size:16})]},C.session)):!re&&!Le&&(0,A.jsxs)("button",{className:"item",onClick:()=>_t("\u65B0\u6545\u4E8B"),children:["\u53BB\u5F00\u59CB\u7B2C\u4E00\u6BB5\u6545\u4E8B ",(0,A.jsx)(vl,{})]})),a==="\u6211\u7684"&&(0,A.jsxs)(A.Fragment,{children:[(0,A.jsxs)("form",{className:"account-name",onSubmit:C=>{C.preventDefault(),Qr()},children:[(0,A.jsx)("label",{htmlFor:"account-username",children:"\u7528\u6237\u540D"}),(0,A.jsxs)("div",{children:[(0,A.jsx)("input",{id:"account-username",disabled:re,value:mt,onChange:C=>{E(C.target.value),R("")},placeholder:"\u8F93\u5165 aita \u7528\u6237\u540D",maxLength:24,autoComplete:"off"}),(0,A.jsx)("button",{type:"submit",disabled:re||!mt.trim()||mt.trim()===T,children:"\u4FDD\u5B58"})]}),(0,A.jsx)("small",{"aria-live":"polite",children:P||"\u65B0\u6545\u4E8B\u4F7F\u7528\u8FD9\u4E2A\u540D\u5B57\uFF0C\u5DF2\u6709\u6545\u4E8B\u4E0D\u53D8\u3002"})]}),(0,A.jsxs)("button",{className:"item",onClick:()=>_t("\u6545\u4E8B"),children:[(0,A.jsx)(Ua,{}),"\u6211\u7684\u6545\u4E8B",(0,A.jsx)(yl,{})]}),!1]}),a==="\u4F5C\u54C1\u8BE6\u60C5"&&o&&f&&(0,A.jsx)(Lc,{work:o,cover:o.poster,actor:f,select:r,choose:()=>{p(0),Ha("\u9009\u62E9\u5F00\u573A")}}),a==="\u9009\u62E9\u5F00\u573A"&&f&&(0,A.jsx)(eC,{hero:f,initial:i,busy:re,select:p,begin:C=>e.pick(f.id,C.id)}),re&&(0,A.jsx)("div",{role:"status",className:"loading",children:(0,A.jsx)(Hn,{})}),Le&&(0,A.jsxs)("div",{role:"alert",children:[Le,Dl&&(0,A.jsx)("button",{onClick:()=>a==="\u6545\u4E8B"?_t(a):Co(),children:"\u91CD\u8BD5"})]}),Dl&&(0,A.jsx)("nav",{children:wL.map(([C,O])=>(0,A.jsxs)("button",{"aria-pressed":a===C,onClick:()=>_t(C),children:[(0,A.jsx)(O,{fill:C===a?"currentColor":"none"}),C]},C))})]})}var vc=(0,AL.createRoot)(document.getElementById("root"));window.addEventListener("pagehide",()=>vc.unmount(),{once:!0});function TL({story:e,rows:a,name:t="\u4F60",fresh:l,pick:u,cover:o,actorId:n}){let f=window.readerBridge??={assets:new Set};o&&f.assets.add(o);let r=rc(a),i=r[0];if(!i){vc.render((0,A.jsx)("main",{children:"\u9009\u62E9\u5DF2\u53D1\u5E03\u89D2\u8272\u540E\u53EF\u9884\u89C8\u4F5C\u54C1\u3002"}));return}o&&(i.poster=o);let p=i.cast.find(c=>c.id===n)||i.cast[0],h=e?["\u9996\u9875","\u4F5C\u54C1\u8BE6\u60C5"]:["\u9996\u9875"],s=async c=>c==="/v1/account"?Response.json({display_name:t}):new Response(null,{status:403});window.studioPost=async(c,v,b)=>c==="characters"?Response.json({characters:a}):c==="list"?Response.json({sessions:[]}):f.post(c,v,b),vc.render((0,A.jsx)(aC,{seed:{story:e,works:r,work:i,actor:p,history:h,name:t,account:s,fresh:l,pick:u}}))}window.mountReader=TL;window.renderStudioWork=TL;})();
/*! Bundled license information:

react/cjs/react.production.js:
  (**
   * @license React
   * react.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

scheduler/cjs/scheduler.production.js:
  (**
   * @license React
   * scheduler.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react-dom/cjs/react-dom.production.js:
  (**
   * @license React
   * react-dom.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react-dom/cjs/react-dom-client.production.js:
  (**
   * @license React
   * react-dom-client.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react/cjs/react-jsx-runtime.production.js:
  (**
   * @license React
   * react-jsx-runtime.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

lucide-react/dist/esm/shared/src/utils/mergeClasses.js:
lucide-react/dist/esm/shared/src/utils/toKebabCase.js:
lucide-react/dist/esm/shared/src/utils/toCamelCase.js:
lucide-react/dist/esm/shared/src/utils/toPascalCase.js:
lucide-react/dist/esm/defaultAttributes.js:
lucide-react/dist/esm/shared/src/utils/hasA11yProp.js:
lucide-react/dist/esm/Icon.js:
lucide-react/dist/esm/createLucideIcon.js:
lucide-react/dist/esm/icons/arrow-left.js:
lucide-react/dist/esm/icons/arrow-right.js:
lucide-react/dist/esm/icons/audio-lines.js:
lucide-react/dist/esm/icons/book-open.js:
lucide-react/dist/esm/icons/check.js:
lucide-react/dist/esm/icons/chevron-down.js:
lucide-react/dist/esm/icons/chevron-left.js:
lucide-react/dist/esm/icons/chevron-right.js:
lucide-react/dist/esm/icons/chevrons-right.js:
lucide-react/dist/esm/icons/circle-plus.js:
lucide-react/dist/esm/icons/circle-user.js:
lucide-react/dist/esm/icons/clock-3.js:
lucide-react/dist/esm/icons/feather.js:
lucide-react/dist/esm/icons/gallery-horizontal-end.js:
lucide-react/dist/esm/icons/heart.js:
lucide-react/dist/esm/icons/house.js:
lucide-react/dist/esm/icons/lock-open.js:
lucide-react/dist/esm/icons/play.js:
lucide-react/dist/esm/icons/quote.js:
lucide-react/dist/esm/icons/rotate-ccw.js:
lucide-react/dist/esm/icons/rotate-cw.js:
lucide-react/dist/esm/icons/search.js:
lucide-react/dist/esm/icons/send.js:
lucide-react/dist/esm/icons/settings-2.js:
lucide-react/dist/esm/icons/smile.js:
lucide-react/dist/esm/icons/sparkles.js:
lucide-react/dist/esm/icons/trophy.js:
lucide-react/dist/esm/icons/user-round.js:
lucide-react/dist/esm/icons/users.js:
lucide-react/dist/esm/icons/volume-2.js:
lucide-react/dist/esm/icons/volume-x.js:
lucide-react/dist/esm/icons/x.js:
lucide-react/dist/esm/lucide-react.js:
  (**
   * @license lucide-react v0.577.0 - ISC
   *
   * This source code is licensed under the ISC license.
   * See the LICENSE file in the root directory of this source tree.
   *)
*/
