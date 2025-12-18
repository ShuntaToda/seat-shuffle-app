"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { generateSeating, type SeatStyle } from "./actions";

export default function Home() {
  const [seatingData, setSeatingData] = useState<(SeatStyle | null)[][]>([]);

  const [userRequest, setUserRequest] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [memberInput, setMemberInput] = useState<string>("");
  const [customMembers, setCustomMembers] = useState<string[]>([]);
  const [memberData, setMemberData] = useState<Record<string, string>[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);

  // メンバーリスト（カスタム入力がある場合はそれを使用、なければ座席データから抽出）
  const members = customMembers.length > 0
    ? customMembers
    : Array.from(
      new Set(
        seatingData
          .flat()
          .filter((seat): seat is SeatStyle => seat !== null && seat.name !== null)
          .map(seat => seat.name as string)
      )
    );

  // メンバー情報を解析して設定
  const handleMemberInputChange = (value: string) => {
    setMemberInput(value);

    if (!value.trim()) {
      setCustomMembers([]);
      setMemberData([]);
      setHeaders([]);
      return;
    }

    const lines = value.split(/\n/).filter(line => line.trim().length > 0);

    if (lines.length === 0) {
      setCustomMembers([]);
      setMemberData([]);
      setHeaders([]);
      return;
    }

    // 最初の行をヘッダーとして判断（カンマが含まれている場合）
    const firstLine = lines[0].trim();
    const hasHeader = firstLine.includes(',');

    let memberList: Record<string, string>[] = [];
    let namesList: string[] = [];
    let headersList: string[] = [];

    if (hasHeader && lines.length > 1) {
      // CSVフォーマット（ヘッダーあり）
      headersList = firstLine.split(',').map(h => h.trim());

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());

        // 一番左の列を名前として使用
        const name = values[0];

        if (name) {
          // 各列のデータをオブジェクトとして保存
          const memberObj: Record<string, string> = {};
          headersList.forEach((header, index) => {
            if (values[index]) {
              memberObj[header] = values[index];
            }
          });

          memberList.push(memberObj);
          namesList.push(name);
        }
      }
    } else {
      // 単純なリスト形式（ヘッダーなし）
      namesList = lines
        .map(line => line.split(',')[0].trim())
        .filter(name => name.length > 0);

      memberList = namesList.map(name => ({ '名前': name }));
      headersList = ['名前'];
    }

    setCustomMembers(namesList);
    setMemberData(memberList);
    setHeaders(headersList);
  };

  const handleGenerate = async () => {
    if (!userRequest.trim()) return;

    setLoading(true);

    const result = await generateSeating(userRequest, members, memberData.length > 0 ? memberData : undefined);

    if (result.success && result.seats.length > 0) {
      setSeatingData(result.seats);
    }

    setLoading(false);
  };

  // 座席のサイズと間隔
  const seatWidth = 120;
  const seatHeight = 80;
  const gapX = 20;
  const gapY = 20;

  // コンテナのサイズを計算
  const containerWidth = seatingData.length > 0 ? seatingData[0].length * (seatWidth + gapX) - gapX : 0;
  const containerHeight = seatingData.length * (seatHeight + gapY) - gapY;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <h1 className="text-3xl font-bold text-gray-900">座席表生成</h1>

        {/* メンバー情報の入力 */}
        <Card>
          <CardHeader>
            <CardTitle>メンバー情報</CardTitle>
            <CardDescription>メンバー名をCSVまたはリスト形式で入力してください</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="member-input">メンバーリスト</Label>
              <Textarea
                id="member-input"
                value={memberInput}
                onChange={(e) => handleMemberInputChange(e.target.value)}
                placeholder="田中&#10;佐藤&#10;鈴木&#10;または&#10;名前,性別&#10;田中,男&#10;佐藤,女"
                rows={6}
                className="font-mono text-sm"
              />
            </div>
            {customMembers.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center">
                  <span className="text-sm text-green-600 font-medium">
                    ✓ {customMembers.length}名
                  </span>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg text-sm space-y-1">
                  <div className="text-gray-700">
                    <strong>設定済み:</strong> {customMembers.join(", ")}
                  </div>
                  {headers.length > 0 && (
                    <div className="text-xs text-gray-600">
                      <strong>項目:</strong> {headers.join(", ")}
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* AIによる座席配置生成 */}
        <Card>
          <CardHeader>
            <CardTitle>座席配置を生成</CardTitle>
            <CardDescription>配置パターンや色の指定を入力してください</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="layout-input">配置の指示</Label>
              <Textarea
                id="layout-input"
                value={userRequest}
                onChange={(e) => setUserRequest(e.target.value)}
                placeholder="例：一行ずつ空席を開けて4x6の座席配置にして。女性は赤色、男性は青色にして。"
                rows={3}
                disabled={loading}
              />
            </div>

            <div className="flex justify-between items-center">
              <p className="text-sm text-gray-700">
                {members.length > 0 ? `${members.length}名のメンバー` : 'メンバー未設定'}
              </p>
              <Button
                onClick={handleGenerate}
                disabled={loading || !userRequest.trim() || members.length === 0}
                size="lg"
              >
                {loading ? "生成中..." : "生成"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 座席表示 */}
        {seatingData.length > 0 ? (
          <>
            <Card>
              <CardContent className="p-8">
                <div
                  className="relative mx-auto"
                  style={{
                    width: containerWidth + 80,
                    height: containerHeight + 80,
                  }}
                >
                  {seatingData.map((row, rowIndex) =>
                    row.map((seat, colIndex) => {
                      const seatName = seat?.name || null;
                      const isEmpty = !seat || !seatName;
                      const bgColor = seat?.color || (isEmpty ? "#F3F4F6" : "#EFF6FF");

                      return (
                        <div
                          key={`${rowIndex}-${colIndex}`}
                          className={`absolute rounded-lg border-2 flex items-center justify-center font-medium transition-all hover:shadow-md ${isEmpty
                            ? "text-gray-400 border-gray-300"
                            : "text-blue-800 border-blue-300 cursor-pointer"
                            }`}
                          style={{
                            left: 40 + colIndex * (seatWidth + gapX),
                            top: 40 + rowIndex * (seatHeight + gapY),
                            width: seatWidth,
                            height: seatHeight,
                            position: "absolute",
                            backgroundColor: bgColor,
                          }}
                        >
                          <span className="text-base">{seatName || "空席"}</span>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>データ構造</CardTitle>
                <CardDescription>生成された座席配置のJSON表現</CardDescription>
              </CardHeader>
              <CardContent>
                <pre className="bg-gray-100 p-4 rounded text-xs overflow-auto max-h-96">
                  {JSON.stringify(seatingData, null, 2)}
                </pre>
              </CardContent>
            </Card>
          </>
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-gray-700">
                メンバー情報を設定して、座席配置を生成してください
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
