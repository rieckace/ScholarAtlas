# API and storage

The Worker serves the frontend and API from the same origin. POST and PUT accept `application/json`. Send private credentials only to your own deployment using `Authorization: Bearer <key>`.

| Method and path | Access | Response |
| --- | --- | --- |
| GET /api/discover?key=18&page=0 | Public | One official page with items, retrieval time, warnings and any source failure |
| GET /api/job | Public | Supported key and page combinations |
| GET /api/watch | Public | Last published batch, listings and source reports |
| POST /api/job | Job key | Merge a reviewed batch and return the batch ID, counts and failed providers |
| GET /api/state | Owner key | Revision and serialized workspace. A guest receives only the guest flag |
| PUT /api/state | Owner key | Save the workspace with an expected revision and return the next revision |

## Try a public request

```sh
curl "http://localhost:8787/api/discover?key=18&page=0"
```

Use the actual port printed by Wrangler. The discovery handler selects a configured source by numeric key. It rejects unknown keys or unsupported page numbers with HTTP 400. A provider failure can return HTTP 200 with an empty items array and a problem message.

## Workspace updates

Read the current revision with GET. Modify the decoded data and serialize it once into the data field before sending PUT. The first write uses revision 0.

```json
{
  "rev": 0,
  "data": "{\"p\":{\"name\":\"Example\"},\"apps\":{},\"ready\":[],\"extra\":[],\"custom\":[]}"
}
```

The API rejects stale writes with 409. Preserve a local copy before refreshing and reconciling edits. The UI supports JSON export. The update limit is 500,000 characters. Store original documents separately.

## Feed updates

The refresh script sends an action of publish with reports and awards arrays. Each report combines a configured key and page with the corresponding discovery response. The optional awards array holds at most 35 reviewed public entries. A job key grants feed publishing access. Keep it separate from the owner key. The script compares the returned batch identifier and unique count against GET /api/watch.

## Database

| Table | Key | Values |
| --- | --- | --- |
| workspace | Integer id 1 | Integer rev and a serialized document containing profile, document readiness, application records, custom listings and notes |
| watch | Text id latest | JSON body containing items, retrieval reports, checked time and batch ID |

The feed rejects a snapshot larger than 1,850,000 bytes. Move to a row per opportunity before approaching that limit. Provider URLs, normalized titles and provider names help detect duplicates. Independent tracks sharing similar names may still need manual review.
