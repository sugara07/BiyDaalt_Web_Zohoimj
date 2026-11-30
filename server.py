import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(Path(__file__).resolve().parent), **kwargs)

    def reply(self, status, message):
        body = json.dumps({'message': message, 'saved': False}, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.path != '/api/feedback':
            self.reply(404, 'Endpoint олдсонгүй.')
            return
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 8192:
                raise ValueError('size')
            data = json.loads(self.rfile.read(size))
            name = data.get('name', '')
            message = data.get('message', '')
            if not isinstance(name, str) or not isinstance(message, str):
                raise ValueError('type')
            if not 2 <= len(name.strip()) <= 60 or not 5 <= len(message.strip()) <= 300:
                raise ValueError('length')
        except (ValueError, TypeError, AttributeError):
            self.reply(400, 'Нэр 2–60, санал 5–300 тэмдэгт байна.')
            return
        self.reply(200, 'Туршилтын санал хүлээн авлаа.')


if __name__ == '__main__':
    print('http://127.0.0.1:8000/news.html', flush=True)
    ThreadingHTTPServer(('127.0.0.1', 8000), Handler).serve_forever()
