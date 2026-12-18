// Size numbers describe the individual in each math story, not a breed standard.
(() => {
"use strict";
const dogs=[["Chihuahua", "Mexico", 17, 2, "Huge ears on a tiny head"],
 ["Maltese", "Mediterranean", 21, 3, "A silky white coat"],
 ["Yorkshire Terrier", "Britain", 20, 3, "A blue and tan coat"],
 ["Pug", "China", 30, 7, "A curly tail"],
 ["Toy Poodle", "France", 24, 2, "Tight springy curls"],
 ["Beagle", "Britain", 36, 10, "Long soft ears"],
 ["English Cocker Spaniel", "Britain", 41, 14, "Wavy ears like ribbons"],
 ["Miniature Schnauzer", "Germany", 33, 7, "A beard and bushy brows"],
 ["Basenji", "Central Africa", 42, 10, "A voice like a yodel"],
 ["Bulldog", "Britain", 37, 21, "A broad wrinkled face"],
 ["Dalmatian", "Croatia", 54, 26, "Spots appear as pups grow"],
 ["Labrador Retriever", "Britain", 57, 32, "A thick tail like an otter"],
 ["Golden Retriever", "Britain", 57, 30, "A feathery golden tail"],
 ["Boxer", "Germany", 60, 29, "A short coat and square jaw"],
 ["Pharaoh Hound", "Malta", 57, 23, "Tall ears and amber eyes"],
 ["Border Collie", "Britain", 52, 18, "Watches sheep with a steady gaze"],
 ["Pembroke Welsh Corgi", "Britain", 28, 12, "Short legs for herding cattle"],
 ["Shetland Sheepdog", "Britain", 37, 9, "A fluffy collar of fur"],
 ["Australian Shepherd", "United States", 50, 24, "Can have two different eye colors"],
 ["German Shepherd", "Germany", 60, 32, "Pointed ears and a long stride"],
 ["Bernese Mountain Dog", "Switzerland", 65, 44, "A black, rust and white coat"],
 ["Siberian Husky", "Siberia", 55, 22, "A sled dog with a thick coat"],
 ["Samoyed", "Siberia", 53, 22, "Upturned lips look like a smile"],
 ["Great Dane", "Germany", 78, 62, "Long legs and giant paws"],
 ["Newfoundland", "Canada", 69, 56, "Webbed feet help with swimming"],
 ["Korean Jindo", "South Korea", 51, 19, "Erect ears and a double coat"],
 ["Shiba Inu", "Japan", 38, 9, "A curled or curved tail"],
 ["Akita Inu", "Japan", 66, 40, "A broad head and curled tail"],
 ["Chow Chow", "China", 48, 26, "A blue-black tongue"],
 ["Dachshund", "Germany", 21, 10, "A long body and short legs"]];
// Transparent, locally bundled breed art. Card listings only decode the front
// portrait. Only an active guest or a park runner can request the other poses.
const file=(i,pose)=>"pack/visitors/"+String(i+1).padStart(2,"0")+"-"+pose+".webp";
function art(i,body=false){
 const portrait='<img class="db-breed" decoding="async" draggable="false" alt="" src="'+file(i,"sit")+'">';
 return body?'<div class="db-pup" data-breed="'+i+'" data-pose="sit" aria-hidden="true">'+portrait+'</div>':portrait;
}
function prepare(el){
 const pup=el?.querySelector(".db-pup");
 if(!pup||pup.children.length!==1||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 for(const pose of ["step","run"]){
  const im=new Image();im.alt="";im.className="db-breed db-"+pose;
  im.draggable=false;im.decoding="async";im.src=file(+pup.dataset.breed,pose);
  pup.append(im);
 }
}
function pose(pup,name,dir){
 if(!pup)return;
 const image=pup.children[name==="step"?1:name==="run"?2:0];
 if(!image?.naturalWidth)name="sit";
 if(pup.dataset.pose!==name)pup.dataset.pose=name;
 const left=dir<0;
 if(pup.classList.contains("db-left")!==left)pup.classList.toggle("db-left",left);
}
window.ZBreeds={dogs,art,prepare,pose};
})();
