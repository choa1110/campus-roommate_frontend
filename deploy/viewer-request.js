// CloudFront viewer request on the web behavior only.
function handler(event) {
  var request = event.request;
  var route;
  try { route = decodeURIComponent(request.uri); } catch (e) { return request; }
  var tab = /^\/(?:홈\/(?:Home|HouseDetail|RoommateDetail|RoommateEdit|FreeDetail)|매물\/House(?:List|Detail|Create)|룸메이트\/Roommate(?:List|Detail|Create|Edit)|자유게시판\/Free(?:List|Detail|Create)|채팅\/ChatList|프로필\/(?:ProfileMain|SavedHouses|Settings|RoommateEdit|MyPosts|RoommateDetail|FreeDetail|HouseDetail))\/?$/.test(route);
  if ((request.method === 'GET' || request.method === 'HEAD') &&
      (tab || /^\/(?:login\/?|chat\/[1-9][0-9]*(?:\/[^/]*)?)?$/.test(request.uri))) {
    request.uri = '/index.html';
  }
  return request;
}
