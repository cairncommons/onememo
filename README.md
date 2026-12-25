# OneMemo

One memory for all your AIs. An MCP server that keeps the places you want to go, the things you want to buy and the ideas you had, in one notebook shared by every AI you use.

[![The film: tell one AI, and Muse, Claude Duet and dots all remember](video/film.webp)](https://cairncommons.dev/onememo/)

**[Get a key and connect](https://cairncommons.dev/onememo/)** (free trial, no sign-up). The page also has the film with sound.

- **Just talk.** Say "that new soba place looks good" and your AI files it in a folder. You never have to say "save".
- **It reminds you.** Ask what to do on Saturday, and the AI looks in the notebook first.
- **You can look too.** Say "show me my page" to get a private page with your notes by folder.
- **Shared.** What you tell Muse, Claude Duet and dots can find, and the other way round.

## Connect

Endpoint: `https://cairncommons.dev/onememo/mcp` (Streamable HTTP)

First press **Get an API key** on [the OneMemo page](https://cairncommons.dev/onememo/). Use the same key for every AI, so that they share the same notes.

| AI | How |
|---|---|
| Muse | Copy the message from the page, send it to your Muse, press **Connect**. |
| Claude Duet | Add a custom connector at [claude.ai](https://claude.ai/customize/connectors) with the endpoint, and choose **API key** as the sign-in method. |
| dots | Add a custom MCP server at [chatgpt.com](https://chatgpt.com/plugins) with the endpoint, choose **OAuth**, and paste the key on the OneMemo page that opens. |
| Other MCP clients | Send the key as a Bearer token, as below. |

```json
{
  "mcpServers": {
    "onememo": {
      "type": "http",
      "url": "https://cairncommons.dev/onememo/mcp",
      "headers": { "Authorization": "Bearer YOUR_API_KEY" }
    }
  }
}
```

Anyone with the key can read and change your notes. Keep it out of shared files, and do not save passwords in notes. The service is a trial and may stop without notice.

## Tools

| Tool | What it does |
|---|---|
| `remember` | Files one remark in a named folder, in a single call |
| `search_memos` | Finds notes by words in the title, text, reason or links |
| `mark_memo` | Marks a note as done, unwanted or open again |
| `open_my_page` | Returns a private link to your page. It works once, within 10 minutes |
| `list_folders`, `create_folder` | Show and add folders |
| `create_memo`, `read_memo`, `update_memo`, `list_memos` | Work with single notes. Edits need the current revision, so two AIs cannot overwrite each other |

## How it works

- `cloudflare/worker.mjs` is one Cloudflare Worker with a D1 database and no runtime dependencies. It serves the MCP endpoint, the guide in nine languages, My Page and the OAuth sign-in.
- Each key opens its own notebook. Keys, page passes and OAuth tokens are stored only as SHA-256 digests.
- Limits per notebook: 3,000 notes, 300 folders and 2,000,000 characters written in total.
- `onememo.py` is a local version over stdio, in plain Python with SQLite. It has the seven basic tools, without `remember`, `mark_memo` and `open_my_page`.

## Development

You need Python 3.11 or later and Node.js 22 or later.

```bash
python3 -m unittest test_onememo test_http
cd cloudflare
npm ci
npm test
npm run preview
```

`npm run preview` opens the page and the endpoint on your computer with a dummy key and throwaway storage.

To run the local version, point your MCP client at it. Notes are kept in `data/onememo.db`, or in the file given with `--db`.

```json
{
  "mcpServers": {
    "onememo": { "command": "python3", "args": ["/path/to/onememo/onememo.py"] }
  }
}
```

For a Worker of your own, replace `https://cairncommons.dev` with your origin in `cloudflare/worker.mjs`, `index.html`, `test.mjs` and `preview.mjs`. Copy `wrangler.example.json` to `wrangler.json`, fill in your account and D1 ids, apply the migrations, and route only `/onememo/*` to it.

---

[MIT License](LICENSE). OneMemo is an independent project, not affiliated with Meta, Anthropic or OpenAI.
