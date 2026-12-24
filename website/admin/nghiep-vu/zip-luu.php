<?php
declare(strict_types=1);
defined('STORE_API') || exit;

// ZIP32 STORE writer. Streaming, bounded buffers, no repeated rewrite of ZIP.
// The V25 limit (512 MiB) is far below ZIP32's 4 GiB limit.
final class StoreBackupZip {
    private $out;
    private array $central=[];
    private int $offset=0;
    private bool $finished=false;
    public function __construct(string $path){
        $this->out=fopen($path,'xb');
        if(!$this->out)throw new RuntimeException('Không tạo được tệp ZIP.');
    }
    private function put(string $data): void {
        $length=strlen($data);$sent=0;
        while($sent<$length){
            $n=fwrite($this->out,substr($data,$sent));
            if($n===false||$n===0)throw new RuntimeException('Không ghi được ZIP. Kiểm tra dung lượng ổ đĩa.');
            $sent+=$n;
        }
        $this->offset+=$length;
        if($this->offset>0x7fffffff)throw new RuntimeException('ZIP vượt giới hạn.');
    }
    private function name(string $name): void {
        if(strlen($name)>4096||str_contains($name,"\\")||str_contains($name,":")||preg_match('~[\x00-\x1f]|(^|/)(?:\.|\.\.)(?:/|$)~',$name)||str_starts_with($name,'/')||str_ends_with($name,'/')||isset($this->central[$name]))throw new RuntimeException('Tên tệp ZIP không hợp lệ.');
        if(count($this->central)>=60000)throw new RuntimeException('Quá nhiều tệp trong bản sao lưu.');
    }
    private function header(string $name,int $size,int $crc,int $mtime): void {
        $this->name($name);
        $d=getdate(max(315532800,$mtime));$year=max(1980,min(2107,$d['year']));
        $date=(($year-1980)<<9)|($d['mon']<<5)|$d['mday'];
        $time=($d['hours']<<11)|($d['minutes']<<5)|intdiv($d['seconds'],2);
        $this->central[$name]=pack('VvvvvvvVVVvvvvvVV',0x02014b50,20,20,0x0800,0,$time,$date,$crc,$size,$size,strlen($name),0,0,0,0,0,$this->offset).$name;
        $this->put(pack('VvvvvvVVVvv',0x04034b50,20,0x0800,0,$time,$date,$crc,$size,$size,strlen($name),0).$name);
    }
    public function addFile(string $path,string $name): array {
        if(is_link($path)||!is_file($path))throw new RuntimeException('Tệp sao lưu không còn tồn tại.');
        $in=fopen($path,'rb');if(!$in)throw new RuntimeException('Không đọc được tệp sao lưu.');
        try {
            $crc=hash_init('crc32b');$sha=hash_init('sha256');$size=0;
            while(!feof($in)){
                $chunk=fread($in,65536);if($chunk===false||($chunk===''&&!feof($in)))throw new RuntimeException('Không đọc hết tệp sao lưu.');
                $size+=strlen($chunk);if($size>0x7fffffff)throw new RuntimeException('Tệp quá lớn.');
                hash_update($crc,$chunk);hash_update($sha,$chunk);
            }
            $crcValue=(int)hexdec(hash_final($crc));$digest=hash_final($sha);
            $mtime=(int)(fstat($in)['mtime']??time());
            $this->header($name,$size,$crcValue,$mtime);
            if(!rewind($in))throw new RuntimeException('Không đọc lại được tệp.');
            $check=hash_init('sha256');$copied=0;
            while(!feof($in)){
                $chunk=fread($in,65536);if($chunk===false||($chunk===''&&!feof($in)))throw new RuntimeException('Tệp bị lỗi khi sao lưu.');
                $copied+=strlen($chunk);if($copied>$size)throw new RuntimeException('Tệp thay đổi khi sao lưu.');
                hash_update($check,$chunk);$this->put($chunk);
            }
            if($copied!==$size||!hash_equals($digest,hash_final($check)))throw new RuntimeException('Tệp thay đổi khi sao lưu. Bật bảo trì rồi thử lại.');
            return ['size'=>$size,'sha256'=>$digest];
        }finally{fclose($in);}
    }
    public function addText(string $name,string $data): void {
        $this->header($name,strlen($data),(int)hexdec(hash('crc32b',$data)),time());$this->put($data);
    }
    public function finish(): void {
        $start=$this->offset;foreach($this->central as $record)$this->put($record);$length=$this->offset-$start;
        $n=count($this->central);$this->put(pack('VvvvvVVv',0x06054b50,0,0,$n,$n,$length,$start,0));
        if(!fflush($this->out))throw new RuntimeException('Không hoàn tất được ZIP.');
        fclose($this->out);$this->finished=true;
    }
    public function __destruct(){if(is_resource($this->out))fclose($this->out);}
}
