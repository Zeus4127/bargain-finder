/* Ranking paused while rebuilt on verified sales. */
window.UM = { CFG: {}, readListings: function () { return []; }, mergeListings: function (a) { return { list: a || [], added: [], dropped: 0, rose: 0, same: 0 }; }, rank: function () { return { top: [], rest: [] }; } };
