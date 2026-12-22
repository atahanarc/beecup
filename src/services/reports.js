const names = keys => keys.map(name=>({name}));
const request = (days, dimensions, metrics, extra={}) => ({
  dateRanges:[{startDate:(days-1)+'daysAgo',endDate:'today'}],
  dimensions:names(dimensions), metrics:names(metrics), ...extra
});

export function reportQueries(days) {
  return [
    request(days, [], ['totalUsers','screenPageViews']),
    request(days, ['itemName'], ['itemsViewed'], {orderBys:[{metric:{metricName:'itemsViewed'},desc:true}],limit:10}),
    request(days, ['contentType'], ['eventCount'], {
      dimensionFilter:{filter:{fieldName:'eventName',stringFilter:{matchType:'EXACT',value:'select_content'}}}
    }),
    request(days, ['hour'], ['screenPageViews']),
  ];
}

export function parseReports([totals,products,places,hours]) {
  const value = (row,index=0) => Number(row?.metricValues?.[index]?.value || 0);
  const sorted = rows => rows.sort((a,b)=>b.count-a.count || a.label.localeCompare(b.label,'tr')).slice(0,8);
  const ranking = (report,prefix='') => sorted((report?.rows||[]).flatMap(row=>{
    const name = row.dimensionValues?.[0]?.value || '';
    const label = name.slice(prefix.length);
    return !name.startsWith(prefix) || !label || label === '(not set)' || !value(row)
      ? [] : [{label,count:value(row)}];
  }));
  return {
    visitors:value(totals.rows?.[0]), views:value(totals.rows?.[0],1),
    products:ranking(products), venues:ranking(places,'select|'), routes:ranking(places,'directions|'),
    hours:ranking(hours).map(x=>({...x,label:x.label+':00'}))
  };
}

// The read-only OAuth grant is requested on a deliberate admin click. Tokens
// never go to Firestore, storage, the console or a third-party reporting server.
export async function readReport(propertyId,days,token) {
  if (!/^\d{4,15}$/.test(propertyId) || ![7,28].includes(days) || !token) throw Error('invalid');
  const url = 'https://analyticsdata.googleapis.com/v1beta/properties/'+propertyId+':batchRunReports';
  const res = await fetch(url, {method:'POST',redirect:'error',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({requests:reportQueries(days)})});
  if (!res.ok) throw Error('report');
  const {reports}=await res.json();
  if (reports?.length!==4) throw Error('report');
  return parseReports(reports);
}
