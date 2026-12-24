import {initLanguage} from "../../dung-chung/js/ngon-ngu.js?v=29";
import {initMusic} from "../chuc-nang/nhac.js?v=29";
import {initDisplayMode} from "../../dung-chung/js/che-do-toi.js?v=29";
initLanguage();
initDisplayMode();
initMusic({standalone:true}).catch(console.warn);
